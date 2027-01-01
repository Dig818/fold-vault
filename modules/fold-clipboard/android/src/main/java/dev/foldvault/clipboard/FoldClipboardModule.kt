package dev.foldvault.clipboard

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.os.Build
import android.os.PersistableBundle
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FoldClipboardModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FoldClipboard")

    AsyncFunction("write") { value: String ->
      try {
        val clipboard = appContext.reactContext?.getSystemService(ClipboardManager::class.java)
        if (clipboard == null || value.isEmpty()) {
          false
        } else {
          val clip = ClipData.newPlainText("", value)
          val flag = if (Build.VERSION.SDK_INT >= 33) {
            ClipDescription.EXTRA_IS_SENSITIVE
          } else {
            "android.content.extra.IS_SENSITIVE"
          }
          clip.description.extras = PersistableBundle().apply { putBoolean(flag, true) }
          clipboard.setPrimaryClip(clip)
          true
        }
      } catch (_: Exception) {
        // Never propagate a platform error containing clipboard data.
        false
      }
    }
  }
}
