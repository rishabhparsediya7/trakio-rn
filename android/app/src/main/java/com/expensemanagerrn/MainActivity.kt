package com.expensemanagerrn

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "Trakio"

  // Android can restore the app after killing it in the background, for
  // example when a notification is tapped. react-native-screens cannot
  // restore its screens and crashes, so start fresh instead.
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
  }

  // A notification tapped while Android is bringing the app back arrives
  // here before React starts. Keeping it as the current intent lets the
  // notification libraries find it and open the right screen.
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
