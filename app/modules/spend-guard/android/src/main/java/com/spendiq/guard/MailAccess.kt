package com.spendiq.guard

import android.accounts.Account
import android.app.Activity
import android.content.Context
import android.content.Intent
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.ClearTokenRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.auth.api.identity.RevokeAccessRequest
import com.google.android.gms.common.api.Scope
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException

private const val ASK_MAIL = 7341
private const val GOOGLE = "com.google"
private val READ_MAIL = listOf(Scope("https://www.googleapis.com/auth/gmail.readonly"))

/** Permission to read Gmail, asked for and given by Google's own screens. The key lasts an hour and is never saved here. */
internal class MailAccess {
  private var waiting: Promise? = null

  /** Resolves to null when the person has to say yes and `ask` is false, or when they close Google's screens. */
  fun token(activity: Activity, account: String?, ask: Boolean, promise: Promise) {
    val request = AuthorizationRequest.builder().setRequestedScopes(READ_MAIL)
      .apply { account?.let { setAccount(Account(it, GOOGLE)) } }.build()
    Identity.getAuthorizationClient(activity).authorize(request)
      .addOnSuccessListener { result ->
        val screen = result.pendingIntent
        when {
          !result.hasResolution() -> promise.resolve(result.accessToken)
          !ask || screen == null -> promise.resolve(null)
          else -> {
            waiting?.resolve(null)
            waiting = promise
            runCatching { activity.startIntentSenderForResult(screen.intentSender, ASK_MAIL, null, 0, 0, 0) }
              .onFailure { waiting = null; promise.reject(failed(it)) }
          }
        }
      }
      .addOnFailureListener { promise.reject(failed(it)) }
  }

  fun answered(activity: Activity, code: Int, data: Intent?) {
    if (code != ASK_MAIL) return
    val promise = waiting ?: return
    waiting = null
    // Closing Google's screens throws too. That is an answer and not a fault.
    promise.resolve(runCatching { Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(data).accessToken }.getOrNull())
  }

  fun forget(context: Context, token: String, promise: Promise) {
    Identity.getAuthorizationClient(context).clearToken(ClearTokenRequest.builder().setToken(token).build())
      .addOnSuccessListener { promise.resolve(null) }.addOnFailureListener { promise.reject(failed(it)) }
  }

  fun revoke(context: Context, account: String, promise: Promise) {
    val request = RevokeAccessRequest.builder().setAccount(Account(account, GOOGLE)).setScopes(READ_MAIL).build()
    Identity.getAuthorizationClient(context).revokeAccess(request)
      .addOnSuccessListener { promise.resolve(null) }.addOnFailureListener { promise.reject(failed(it)) }
  }

  private fun failed(e: Throwable) = CodedException("MAIL", "Google could not open Gmail: ${e.javaClass.simpleName}", null)
}
