import crypto from 'crypto'

// Use the ENCRYPTION_KEY env var, and hash it to ensure it is exactly 32 bytes.
// This prevents key-length errors if the user configures a key of arbitrary length.
function getEncryptionKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY || 'default-encryption-secret-key-fallback-32-chars'
  return crypto.createHash('sha256').update(secret).digest()
}

/**
 * Encrypts a string using AES-256-GCM.
 * Returns a colon-separated string in the format: iv_hex:auth_tag_hex:ciphertext_hex
 */
export function encrypt(text: string): string {
  if (!text) return ''

  const key = getEncryptionKey()
  const iv = crypto.randomBytes(12) // GCM standard IV length is 12 bytes
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)

  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')

  const authTag = cipher.getAuthTag().toString('hex')

  return `${iv.toString('hex')}:${authTag}:${encrypted}`
}

/**
 * Decrypts a string that was encrypted using AES-256-GCM.
 * Expects the colon-separated format from encrypt().
 * If the text does not match the format or decryption fails, returns empty string.
 */
export function decrypt(cipherText: string): string {
  if (!cipherText) return ''

  const parts = cipherText.split(':')
  if (parts.length !== 3) {
    // If the data is not in the correct encrypted format, return it as-is (e.g. if it was stored unencrypted)
    return cipherText
  }

  try {
    const key = getEncryptionKey()
    const iv = Buffer.from(parts[0], 'hex')
    const authTag = Buffer.from(parts[1], 'hex')
    const encryptedText = parts[2]

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)

    let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  } catch (error) {
    console.error('Decryption failed:', error)
    return ''
  }
}
