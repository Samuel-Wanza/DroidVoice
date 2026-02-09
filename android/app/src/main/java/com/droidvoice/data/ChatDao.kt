package com.droidvoice.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ChatDao {
    @Query("SELECT * FROM chat_messages ORDER BY timestamp ASC")
    fun getAll(): Flow<List<ChatEntity>>

    @Query("SELECT * FROM chat_messages ORDER BY timestamp ASC")
    suspend fun getAllOnce(): List<ChatEntity>

    @Insert
    suspend fun insert(msg: ChatEntity): Long

    @Query("UPDATE chat_messages SET status = :status WHERE id = :id")
    suspend fun updateStatus(id: Long, status: String)

    @Query("UPDATE chat_messages SET status = :status")
    suspend fun updateAllStatus(status: String)

    @Query("DELETE FROM chat_messages")
    suspend fun deleteAll()
}
