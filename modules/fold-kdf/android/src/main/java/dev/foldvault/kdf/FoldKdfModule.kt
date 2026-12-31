package dev.foldvault.kdf

import com.lambdapioneer.argon2kt.Argon2Kt
import com.lambdapioneer.argon2kt.Argon2Mode
import com.lambdapioneer.argon2kt.Argon2Version
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.nio.ByteBuffer

class FoldKdfModule : Module() {
  private val engine by lazy { Argon2Kt() }

  override fun definition() = ModuleDefinition {
    Name("FoldKdf")

    // Expo runs AsyncFunction off the UI and JS threads. The parameters are
    // part of the v1 file format, never supplied by a caller or the database.
    AsyncFunction("deriveV1") { password: ByteArray, salt: ByteArray ->
      try {
        require(salt.size == 16)
        val result = engine.hash(
          mode = Argon2Mode.ARGON2_ID,
          password = password,
          salt = salt,
          tCostInIterations = 2,
          mCostInKibibyte = 19456,
          parallelism = 1,
          hashLengthInBytes = 32,
          version = Argon2Version.V13
        )
        try {
          result.rawHashAsByteArray()
        } finally {
          result.rawHash.erase()
          result.encodedOutput.erase()
        }
      } finally {
        password.fill(0)
      }
    }
  }
}

private fun ByteBuffer.erase() {
  clear()
  while (hasRemaining()) put(0.toByte())
}
