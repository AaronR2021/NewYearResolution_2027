const { withMainActivity } = require('expo/config-plugins');

const MARKER = 'lifeos-blank-screen-recovery';

const IMPORTS = `import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
`;

const RECOVERY = `
  // ${MARKER}
  // Google sign-in can leave MainActivity resumed on a stopped Fabric surface.
  // Recreating the activity repeats that bug. A single process restart matches
  // the cold start that paints the dashboard again.
  private val blankScreenHandler = Handler(Looper.getMainLooper())
  private var blankScreenCheck: Runnable? = null

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }

  override fun onResume() {
    super.onResume()
    scheduleBlankScreenRecovery()
  }

  override fun onPause() {
    blankScreenCheck?.let { blankScreenHandler.removeCallbacks(it) }
    blankScreenCheck = null
    super.onPause()
  }

  private fun scheduleBlankScreenRecovery() {
    blankScreenCheck?.let { blankScreenHandler.removeCallbacks(it) }
    val check = Runnable {
      if (isFinishing || isDestroyed) {
        return@Runnable
      }
      val prefs = getSharedPreferences("lifeos", MODE_PRIVATE)
      if (hasPaintedContent(window.decorView)) {
        prefs.edit().putBoolean("blank_restart_done", false).apply()
        return@Runnable
      }
      if (prefs.getBoolean("blank_restart_done", false)) {
        return@Runnable
      }
      prefs.edit().putBoolean("blank_restart_done", true).commit()
      restartAppProcess()
    }
    blankScreenCheck = check
    blankScreenHandler.postDelayed(check, 2200)
  }

  private fun restartAppProcess() {
    val launch = packageManager.getLaunchIntentForPackage(packageName) ?: return
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
    startActivity(launch)
    finishAffinity()
    android.os.Process.killProcess(android.os.Process.myPid())
  }

  private fun hasPaintedContent(view: View): Boolean {
    if (view.visibility != View.VISIBLE || view.width <= 0 || view.height <= 0) {
      return false
    }
    if (view is TextView && !view.text.isNullOrBlank()) {
      return true
    }
    if (view is ImageView && view.drawable != null) {
      return true
    }
    if (view.javaClass.name.contains("Image") && view.width > 1 && view.height > 1) {
      return true
    }
    if (view is ViewGroup) {
      for (index in 0 until view.childCount) {
        if (hasPaintedContent(view.getChildAt(index))) {
          return true
        }
      }
    }
    return false
  }
`;

function withBlankScreenRecovery(config) {
  return withMainActivity(config, (mod) => {
    if (mod.modResults.language !== 'kt') {
      throw new Error('Blank screen recovery currently supports Kotlin MainActivity only.');
    }

    let contents = mod.modResults.contents;
    if (contents.includes(MARKER)) {
      return mod;
    }

    if (!contents.includes('import android.os.Bundle')) {
      throw new Error('Could not find the MainActivity import block.');
    }

    contents = contents.replace('import android.os.Bundle', `${IMPORTS}import android.os.Bundle`);

    const closing = contents.lastIndexOf('}');
    if (closing === -1) {
      throw new Error('Could not find the end of MainActivity.');
    }

    contents = `${contents.slice(0, closing)}${RECOVERY}}\n`;
    mod.modResults.contents = contents;
    return mod;
  });
}

module.exports = withBlankScreenRecovery;
