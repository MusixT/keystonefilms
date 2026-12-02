<?php
/**
 * Plugin Name: Keystone headless revalidate
 * Description: Tells the Next.js site to refresh when a Work is published, updated or trashed.
 *
 * Install: upload to wp-content/mu-plugins/ (create the folder if missing).
 * Then add to wp-config.php (above "That's all, stop editing"):
 *   define('KEYSTONE_FRONTEND_URL', 'https://your-vercel-staging-or-live-url');
 *   define('KEYSTONE_REVALIDATE_SECRET', 'same value as REVALIDATE_SECRET in Vercel');
 */

if (!defined('ABSPATH')) exit;

function keystone_ping_frontend($post_id) {
    if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) return;
    if (get_post_type($post_id) !== 'works') return;
    if (!defined('KEYSTONE_FRONTEND_URL') || !defined('KEYSTONE_REVALIDATE_SECRET')) return;

    wp_remote_post(rtrim(KEYSTONE_FRONTEND_URL, '/') . '/api/revalidate', [
        'timeout'  => 5,
        'blocking' => false,
        'headers'  => ['x-revalidate-secret' => KEYSTONE_REVALIDATE_SECRET],
    ]);
}

// ACF saves its fields after save_post, so hook in late to send the final data.
add_action('acf/save_post', 'keystone_ping_frontend', 20);
add_action('trashed_post', 'keystone_ping_frontend');
add_action('untrashed_post', 'keystone_ping_frontend');
