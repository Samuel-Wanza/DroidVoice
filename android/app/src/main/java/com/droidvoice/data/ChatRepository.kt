package com.droidvoice.data

import android.content.Context
import kotlinx.coroutines.flow.Flow

class ChatRepository(context: Context) {
    private val db = AppDatabase.create(context)
    private val dao = db.chatDao()

    fun getAllMessages(): Flow<List<ChatEntity>> = dao.getAll()

    suspend fun addMessage(role: String, text: String): Long {
        return dao.insert(ChatEntity(role = role, text = text))
    }

    suspend fun markAllRead() { dao.updateAllStatus("read") }

    suspend fun updateStatus(id: Long, status: String) { dao.updateStatus(id, status) }

    suspend fun getAllOnce(): List<ChatEntity> = dao.getAllOnce()

    suspend fun clear() { dao.deleteAll() }
}
