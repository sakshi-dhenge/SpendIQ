package com.spendiq.guard

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Telephony.Sms

internal const val INBOX_CHANGED = "onInboxChanged"

/** Only the build made with SPENDIQ_SMS=1 declares the permission. In every other build this feature doesn't exist. */
internal fun Context.canAskForMessages() =
  packageManager.getPackageInfo(packageName, PackageManager.GET_PERMISSIONS)
    .requestedPermissions.orEmpty().contains(Manifest.permission.READ_SMS)

/** Indian banks and shops must send under a name, such as "VM-HDFCBK-S". A sender with no letter in it is a phone number. */
internal fun isBusinessSender(sender: String?) = sender?.any { it in 'a'..'z' || it in 'A'..'Z' } == true

/**
 * Messages received after `since`, oldest first. The text of a message from a phone number is never read out of the inbox.
 * Nothing here may be logged or saved.
 */
internal fun Context.messagesSince(since: Long): List<Map<String, Any>> {
  val found = mutableListOf<Map<String, Any>>()
  checkNotNull(contentResolver.query(
    Sms.Inbox.CONTENT_URI, arrayOf(Sms.ADDRESS, Sms.DATE, Sms.BODY, Sms._ID), "${Sms.DATE} > ?", arrayOf(since.toString()), "${Sms.DATE} ASC"
  )) { "Inbox unavailable" }.use { row ->
    while (row.moveToNext()) {
      val from = row.getString(0)
      if (!isBusinessSender(from)) continue
      found += mapOf("rowId" to row.getString(3), "from" to from, "at" to row.getLong(1), "text" to row.getString(2).orEmpty())
    }
  }
  return found
}

/**
 * Says that the inbox changed, without saying what arrived. The phone writes a message before it announces the change, so
 * the reader always finds it there. An SMS receiver would need a second permission and could run before that.
 */
internal class InboxWatch(private val context: Context, private val changed: () -> Unit) :
  ContentObserver(Handler(Looper.getMainLooper())) {
  fun start() = context.contentResolver.registerContentObserver(Sms.CONTENT_URI, true, this)
  fun stop() = context.contentResolver.unregisterContentObserver(this)
  override fun onChange(selfChange: Boolean) = changed()
}
