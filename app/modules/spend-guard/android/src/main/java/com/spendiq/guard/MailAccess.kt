package com.spendiq.guard

import android.accounts.Account
import android.app.Activity
import android.content.Context
import android.content.Intent
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.ClearTokenRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.auth.api.identity.RevokeAccessRequest
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Scope
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException

private const val ASK_MAIL = 7341
private const val GOOGLE = "com.google"
private val READ_MAIL = listOf(Scope("https://www.googleapis.com/auth/gmail.readonly"))

/** Permission to read Gmail, asked for and given by Google's own screens. The key lasts an hour and is never saved here. */
internal class MailAccess {
  private var waiting: Promise? = null

  /** Resolves to null when the person has to say yes and `ask` is false. Only Google's screen needs an activity. */
  fun token(context: Context, activity: Activity?, account: String?, ask: Boolean, promise: Promise) {
    val request = AuthorizationRequest.builder().setRequestedScopes(READ_MAIL)
      // Without a name Google would hand back the account it already knows, and a second one could never be added.
      .apply { if (account != null) setAccount(Account(account, GOOGLE)) else if (ask) setPrompt(AuthorizationRequest.Prompt.SELECT_ACCOUNT) }.build()
    val client = if (activity == null) Identity.getAuthorizationClient(context) else Identity.getAuthorizationClient(activity)
    client.authorize(request)
      .addOnSuccessListener { result ->
        val screen = result.pendingIntent
        when {
          !result.hasResolution() -> promise.resolve(result.accessToken)
          !ask || activity == null || screen == null -> promise.resolve(null)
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
    // Going back brings nothing with it, which Google's reader would call a fault of its own.
    if (data == null) return promise.reject(CodedException("MAIL_${CommonStatusCodes.CANCELED}", "Google's screen was closed", null))
    runCatching { Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(data).accessToken }
      .onSuccess { promise.resolve(it) }.onFailure { promise.reject(failed(it)) }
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

  /** Only Google's numbers go on, such as MAIL_10_28444. Its words can name the account. */
  private fun failed(e: Throwable): CodedException {
    val status = (e as? ApiException)?.statusCode ?: 0
    val detail = Regex("\\[(\\d+)]").find(e.message.orEmpty())?.let { "_${it.groupValues[1]}" }.orEmpty()
    return CodedException("MAIL_$status$detail", "Google could not open Gmail", null)
  }
}
