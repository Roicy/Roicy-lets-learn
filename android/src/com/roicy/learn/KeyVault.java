package com.roicy.learn;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.system.Os;
import android.webkit.JavascriptInterface;

import java.io.DataInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.Key;
import java.security.KeyStore;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Expose only to a WebView whose entire frame tree is trusted local content. */
public final class KeyVault {
    private static final Object LOCK = new Object();
    private static final String PROVIDER = "AndroidKeyStore";
    private static final String ALIAS = "com.roicy.learn.vault.v1";
    private static final String NAME = "zhizhan-vault.bin";
    private static final String CIPHER = "AES/GCM/NoPadding";
    private static final int IV_BYTES = 12;
    private static final int TAG_BYTES = 16;
    private static final int LIMIT = 16 * 1024;
    // On disk: authenticated version byte, random IV, ciphertext and GCM tag.
    private static final byte[] VERSION = {1};
    private final Context context;

    public KeyVault(Context context) {
        this.context = context.getApplicationContext();
    }

    private Path path() throws IOException {
        File dir = context.getNoBackupFilesDir();
        if (dir == null || !dir.isDirectory()) throw new IOException();
        return dir.toPath().resolve(NAME);
    }

    private static KeyStore openStore() throws GeneralSecurityException, IOException {
        KeyStore store = KeyStore.getInstance(PROVIDER);
        store.load(null);
        return store;
    }

    private static SecretKey key(boolean create) throws GeneralSecurityException, IOException {
        KeyStore store = openStore();
        if (store.containsAlias(ALIAS)) {
            Key existing = store.getKey(ALIAS, null);
            if (existing instanceof SecretKey) return (SecretKey) existing;
            throw new GeneralSecurityException();
        }
        if (!create) throw new GeneralSecurityException();
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER);
        generator.init(new KeyGenParameterSpec.Builder(ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build());
        return generator.generateKey();
    }

    /** Empty string means absent. A failure must not be mistaken for a missing value. */
    @JavascriptInterface
    public String read() {
        synchronized (LOCK) {
            byte[] plain = null;
            try {
                Path file = path();
                long length;
                try {
                    length = Files.size(file);
                } catch (NoSuchFileException absent) {
                    return "";
                }
                int overhead = VERSION.length + IV_BYTES + TAG_BYTES;
                if (length <= overhead || length > overhead + LIMIT) return null;
                byte[] iv = new byte[IV_BYTES];
                byte[] encrypted = new byte[(int) length - VERSION.length - IV_BYTES];
                try (DataInputStream in = new DataInputStream(Files.newInputStream(file))) {
                    if (in.readByte() != VERSION[0]) return null;
                    in.readFully(iv);
                    in.readFully(encrypted);
                    if (in.read() != -1) return null;
                }
                Cipher cipher = Cipher.getInstance(CIPHER);
                cipher.init(Cipher.DECRYPT_MODE, key(false), new GCMParameterSpec(TAG_BYTES * 8, iv));
                cipher.updateAAD(VERSION);
                plain = cipher.doFinal(encrypted);
                return new String(plain, StandardCharsets.UTF_8);
            } catch (Exception failure) {
                return null;
            } finally {
                if (plain != null) Arrays.fill(plain, (byte) 0);
            }
        }
    }

    @JavascriptInterface
    public boolean write(String value) {
        if (value == null || value.isEmpty() || value.length() > LIMIT) return false;
        synchronized (LOCK) {
            byte[] plain = null;
            Path pending = null;
            try {
                Path file = path();
                if (!StandardCharsets.UTF_8.newEncoder().canEncode(value)) return false;
                plain = value.getBytes(StandardCharsets.UTF_8);
                if (plain.length > LIMIT) return false;
                Cipher cipher = Cipher.getInstance(CIPHER);
                // AndroidKeyStore generates a fresh IV for every encryption.
                cipher.init(Cipher.ENCRYPT_MODE, key(true));
                byte[] iv = cipher.getIV();
                if (iv == null || iv.length != IV_BYTES) return false;
                cipher.updateAAD(VERSION);
                byte[] encrypted = cipher.doFinal(plain);
                if (encrypted.length != plain.length + TAG_BYTES) return false;

                pending = file.resolveSibling(NAME + ".new");
                try (FileOutputStream out = new FileOutputStream(pending.toFile())) {
                    out.write(VERSION);
                    out.write(iv);
                    out.write(encrypted);
                    out.getFD().sync();
                }
                // Same-directory rename either replaces the old file atomically or throws.
                Os.rename(pending.toString(), file.toString());
                pending = null;
                return true;
            } catch (Exception failure) {
                return false;
            } finally {
                if (plain != null) Arrays.fill(plain, (byte) 0);
                if (pending != null) {
                    try {
                        Files.deleteIfExists(pending);
                    } catch (Exception ignored) {
                        // The write already failed. Only ciphertext can remain here.
                    }
                }
            }
        }
    }

    @JavascriptInterface
    public boolean clear() {
        synchronized (LOCK) {
            boolean removed = false;
            try {
                Path file = path();
                Files.deleteIfExists(file);
                Files.deleteIfExists(file.resolveSibling(NAME + ".new"));
                removed = true;
            } catch (Exception ignored) {
                // Still destroy the wrapping key if filesystem cleanup failed.
            }
            try {
                KeyStore store = openStore();
                if (store.containsAlias(ALIAS)) store.deleteEntry(ALIAS);
                return removed && !store.containsAlias(ALIAS);
            } catch (Exception failure) {
                return false;
            }
        }
    }
}
