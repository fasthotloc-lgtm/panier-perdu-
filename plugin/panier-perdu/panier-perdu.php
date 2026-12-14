<?php
/**
 * Plugin Name:       Panier Perdu
 * Plugin URI:        https://panier-perdu-lime-seven.vercel.app
 * Description:       Détecte les paniers abandonnés de votre boutique WooCommerce et les transmet à Panier Perdu, qui relance vos clients automatiquement.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Panier Perdu
 * License:           GPL-2.0-or-later
 * Text Domain:       panier-perdu
 * WC requires at least: 7.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'PANIER_PERDU_API', 'https://panier-perdu-lime-seven.vercel.app/api/woocommerce' );
define( 'PANIER_PERDU_OPTION', 'panier_perdu_cle' );
define( 'PANIER_PERDU_DUREE', 30 * DAY_IN_SECONDS );

// Compatible avec le stockage des commandes HPOS de WooCommerce.
add_action( 'before_woocommerce_init', function () {
	if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'cart_checkout_blocks', __FILE__, true );
	}
} );

/* -------------------------------------------------------------------------
 * Envoi vers Panier Perdu
 * ---------------------------------------------------------------------- */

function panier_perdu_envoyer( $donnees, $attendre = false ) {
	$cle = trim( (string) get_option( PANIER_PERDU_OPTION, '' ) );
	if ( '' === $cle ) {
		return new WP_Error( 'pp_sans_cle', 'Aucune clé de connexion enregistrée.' );
	}
	return wp_remote_post(
		PANIER_PERDU_API,
		array(
			'timeout'  => $attendre ? 15 : 3,
			'blocking' => $attendre,
			'headers'  => array(
				'Content-Type'        => 'application/json',
				'x-panier-perdu-cle'  => $cle,
			),
			'body'     => wp_json_encode( $donnees ),
		)
	);
}

/* -------------------------------------------------------------------------
 * Réglages : WooCommerce > Panier Perdu
 * ---------------------------------------------------------------------- */

add_action( 'admin_menu', function () {
	add_submenu_page( 'woocommerce', 'Panier Perdu', 'Panier Perdu', 'manage_woocommerce', 'panier-perdu', 'panier_perdu_page_reglages' );
}, 99 );

add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), function ( $liens ) {
	array_unshift( $liens, '<a href="' . esc_url( admin_url( 'admin.php?page=panier-perdu' ) ) . '">Réglages</a>' );
	return $liens;
} );

function panier_perdu_page_reglages() {
	if ( ! current_user_can( 'manage_woocommerce' ) ) {
		return;
	}
	$message = '';
	$classe  = 'notice-success';

	if ( isset( $_POST['panier_perdu_cle'] ) && check_admin_referer( 'panier_perdu_reglages' ) ) {
		$cle = strtolower( preg_replace( '/[^a-fA-F0-9]/', '', sanitize_text_field( wp_unslash( $_POST['panier_perdu_cle'] ) ) ) );
		update_option( PANIER_PERDU_OPTION, $cle, false );

		$rep = panier_perdu_envoyer( array( 'type' => 'test' ), true );
		if ( is_wp_error( $rep ) ) {
			$message = 'Clé enregistrée, mais le test a échoué : ' . $rep->get_error_message();
			$classe  = 'notice-error';
		} else {
			$corps = json_decode( wp_remote_retrieve_body( $rep ), true );
			if ( 200 === wp_remote_retrieve_response_code( $rep ) && ! empty( $corps['ok'] ) ) {
				$message = 'Connexion réussie avec « ' . esc_html( $corps['boutique'] ) . ' ». Les paniers abandonnés sont maintenant suivis.';
			} else {
				$message = 'Cette clé n\'est pas reconnue. Copiez-la à nouveau depuis votre espace Panier Perdu.';
				$classe  = 'notice-error';
			}
		}
	}

	$cle = (string) get_option( PANIER_PERDU_OPTION, '' );
	?>
	<div class="wrap">
		<h1>Panier Perdu</h1>
		<?php if ( $message ) : ?>
			<div class="notice <?php echo esc_attr( $classe ); ?>"><p><?php echo esc_html( $message ); ?></p></div>
		<?php endif; ?>
		<p>Collez ici la clé de connexion affichée dans votre espace Panier Perdu, puis enregistrez.</p>
		<form method="post">
			<?php wp_nonce_field( 'panier_perdu_reglages' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="panier_perdu_cle">Clé de connexion</label></th>
					<td><input name="panier_perdu_cle" id="panier_perdu_cle" type="text" class="regular-text code" value="<?php echo esc_attr( $cle ); ?>" autocomplete="off" spellcheck="false"></td>
				</tr>
			</table>
			<?php submit_button( 'Enregistrer et tester la connexion' ); ?>
		</form>
	</div>
	<?php
}

/* -------------------------------------------------------------------------
 * Détection : le client saisit son email sur la page de paiement
 * ---------------------------------------------------------------------- */

add_action( 'wp_enqueue_scripts', function () {
	if ( ! function_exists( 'is_checkout' ) || ! is_checkout() || is_wc_endpoint_url( 'order-received' ) ) {
		return;
	}
	if ( '' === get_option( PANIER_PERDU_OPTION, '' ) ) {
		return;
	}
	wp_register_script( 'panier-perdu', '', array(), '1.0.0', true );
	wp_enqueue_script( 'panier-perdu' );
	wp_add_inline_script(
		'panier-perdu',
		'window.PanierPerdu=' . wp_json_encode( array( 'ajax' => admin_url( 'admin-ajax.php' ) ) ) . ';' . panier_perdu_script()
	);
} );

function panier_perdu_script() {
	return <<<'JS'
(function () {
  var dernier = "";
  function valeur(sel) {
    var el = document.querySelector(sel);
    return el && el.value ? el.value.trim() : "";
  }
  function envoyer() {
    var email = valeur("#billing_email") || valeur("#email") || valeur("form.checkout input[type=email]") || valeur(".wc-block-checkout input[type=email]");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return;
    var prenom = valeur("#billing_first_name") || valeur("#billing-first_name") || valeur("#shipping-first_name");
    var cle = email + "|" + prenom;
    if (cle === dernier) return;
    dernier = cle;
    var data = new FormData();
    data.append("action", "panier_perdu_capture");
    data.append("email", email);
    data.append("prenom", prenom);
    fetch(window.PanierPerdu.ajax, { method: "POST", body: data, credentials: "same-origin" }).catch(function () {});
  }
  var minuterie;
  document.addEventListener("change", function () { clearTimeout(minuterie); minuterie = setTimeout(envoyer, 400); }, true);
  document.addEventListener("focusout", function () { clearTimeout(minuterie); minuterie = setTimeout(envoyer, 400); }, true);
  window.addEventListener("load", function () { setTimeout(envoyer, 1500); });
})();
JS;
}

add_action( 'wp_ajax_panier_perdu_capture', 'panier_perdu_capture' );
add_action( 'wp_ajax_nopriv_panier_perdu_capture', 'panier_perdu_capture' );

function panier_perdu_capture() {
	if ( ! function_exists( 'WC' ) || ! WC()->cart || ! WC()->session ) {
		wp_send_json( array( 'ok' => false ), 200 );
	}
	$email  = sanitize_email( wp_unslash( $_POST['email'] ?? '' ) );
	$prenom = sanitize_text_field( wp_unslash( $_POST['prenom'] ?? '' ) );
	if ( ! is_email( $email ) || WC()->cart->is_empty() ) {
		wp_send_json( array( 'ok' => false ), 200 );
	}

	// Garde-fou : au plus 20 envois par visiteur.
	$compteur = (int) WC()->session->get( 'panier_perdu_envois', 0 );
	if ( $compteur >= 20 ) {
		wp_send_json( array( 'ok' => false ), 200 );
	}
	WC()->session->set( 'panier_perdu_envois', $compteur + 1 );

	$jeton = WC()->session->get( 'panier_perdu_jeton' );
	if ( ! $jeton || ! preg_match( '/^[A-Za-z0-9]{24}$/', $jeton ) ) {
		$jeton = wp_generate_password( 24, false, false );
		WC()->session->set( 'panier_perdu_jeton', $jeton );
	}

	$lignes   = array();
	$articles = array();
	foreach ( WC()->cart->get_cart() as $item ) {
		$produit = $item['data'];
		if ( ! $produit ) {
			continue;
		}
		$lignes[]   = array(
			'nom'      => wp_strip_all_tags( $produit->get_name() ),
			'quantite' => (int) $item['quantity'],
			'prix'     => (float) $item['line_total'] + (float) $item['line_tax'],
		);
		$articles[] = array(
			'produit'   => (int) $item['product_id'],
			'variation' => (int) $item['variation_id'],
			'attributs' => isset( $item['variation'] ) ? (array) $item['variation'] : array(),
			'quantite'  => (int) $item['quantity'],
		);
	}
	if ( empty( $articles ) ) {
		wp_send_json( array( 'ok' => false ), 200 );
	}

	// On garde le contenu ici, sur la boutique, pour pouvoir le remettre dans le panier au retour du client.
	set_transient( 'panier_perdu_' . $jeton, $articles, PANIER_PERDU_DUREE );

	panier_perdu_envoyer(
		array(
			'type'         => 'panier',
			'reference'    => $jeton,
			'email'        => $email,
			'prenom'       => $prenom,
			'contenu'      => $lignes,
			'montant'      => (float) WC()->cart->get_total( 'edit' ),
			'lien_reprise' => add_query_arg( 'panier_perdu', $jeton, home_url( '/' ) ),
		)
	);
	wp_send_json( array( 'ok' => true ), 200 );
}

/* -------------------------------------------------------------------------
 * Retour du client : le lien de la relance remet son panier en place
 * ---------------------------------------------------------------------- */

add_action( 'wp_loaded', function () {
	if ( empty( $_GET['panier_perdu'] ) || ! function_exists( 'WC' ) || is_admin() ) {
		return;
	}
	$jeton = preg_replace( '/[^A-Za-z0-9]/', '', wp_unslash( $_GET['panier_perdu'] ) );
	$articles = get_transient( 'panier_perdu_' . $jeton );

	if ( ! WC()->session ) {
		return;
	}
	if ( ! WC()->session->has_session() ) {
		WC()->session->set_customer_session_cookie( true );
	}

	if ( is_array( $articles ) && ! empty( $articles ) && WC()->cart ) {
		WC()->cart->empty_cart();
		foreach ( $articles as $a ) {
			WC()->cart->add_to_cart( (int) $a['produit'], max( 1, (int) $a['quantite'] ), (int) $a['variation'], (array) $a['attributs'] );
		}
		WC()->session->set( 'panier_perdu_jeton', $jeton );

		if ( ! empty( $_GET['code'] ) ) {
			$code = wc_format_coupon_code( sanitize_text_field( wp_unslash( $_GET['code'] ) ) );
			if ( $code && wc_get_coupon_id_by_code( $code ) && ! WC()->cart->has_discount( $code ) ) {
				WC()->cart->apply_coupon( $code );
			}
		}
	}
	wp_safe_redirect( wc_get_checkout_url() );
	exit;
}, 20 );

/* -------------------------------------------------------------------------
 * Commande payée : on prévient Panier Perdu (arrêt des relances + compteur)
 * ---------------------------------------------------------------------- */

function panier_perdu_lier_commande( $commande ) {
	if ( ! $commande instanceof WC_Order || ! WC()->session ) {
		return;
	}
	$jeton = WC()->session->get( 'panier_perdu_jeton' );
	if ( $jeton ) {
		$commande->update_meta_data( '_panier_perdu_jeton', $jeton );
		$commande->save();
		WC()->session->set( 'panier_perdu_jeton', null );
	}
}
add_action( 'woocommerce_checkout_order_created', 'panier_perdu_lier_commande' );
add_action( 'woocommerce_store_api_checkout_order_processed', 'panier_perdu_lier_commande' );

function panier_perdu_commande_payee( $id_commande ) {
	$commande = wc_get_order( $id_commande );
	if ( ! $commande || $commande->get_meta( '_panier_perdu_signale' ) ) {
		return;
	}
	$commande->update_meta_data( '_panier_perdu_signale', 1 );
	$commande->save();

	panier_perdu_envoyer(
		array(
			'type'      => 'commande',
			'reference' => (string) $commande->get_meta( '_panier_perdu_jeton' ),
			'email'     => $commande->get_billing_email(),
			'montant'   => (float) $commande->get_total(),
		)
	);
}
add_action( 'woocommerce_order_status_processing', 'panier_perdu_commande_payee' );
add_action( 'woocommerce_order_status_completed', 'panier_perdu_commande_payee' );
add_action( 'woocommerce_order_status_on-hold', 'panier_perdu_commande_payee' );
