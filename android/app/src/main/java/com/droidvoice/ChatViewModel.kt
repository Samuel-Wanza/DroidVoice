package com.droidvoice

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.droidvoice.data.ChatRepository
import com.droidvoice.network.BackendApi
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.File

data class ChatMessage(val id: Long, val role: String, val text: String, val timestamp: Long = System.currentTimeMillis(), val status: String = "sent")

class ChatViewModel(application: Application) : AndroidViewModel(application) {
    private val api = BackendApi.create()
    private val repo = ChatRepository(application)

    // Expose messages from Room as a StateFlow
    val messages: StateFlow<List<ChatMessage>> = repo.getAllMessages()
        .map { list -> list.map { ChatMessage(it.id, it.role, it.text, it.timestamp, it.status) } }
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    private suspend fun persist(role: String, text: String): Long {
        return repo.addMessage(role, text)
    }

    fun sendCommand(command: String, stepTitle: String = "General") {
        if (command.isBlank()) return

        viewModelScope.launch {
            try {
                // persist user message
                persist("user", command)

                val parseResp = api.parse(com.droidvoice.network.ParseRequest(command))
                val parsedText = "Parsed: ${parseResp.parsed ?: "(none)"}"
                persist("system", parsedText)

                val advice = api.advice(com.droidvoice.network.AdviceRequest(stepTitle, command))
                persist("model", advice.text ?: "(no response)")
            } catch (e: Exception) {
                persist("error", "Network error: ${e.message}")
            }
        }
    }

    fun markAllRead() {
        viewModelScope.launch { repo.markAllRead() }
    }

    suspend fun exportMessages(): String? {
        return try {
            val list = repo.getAllOnce()
            val content = StringBuilder()
            list.forEach { m ->
                content.append("[${m.timestamp}] ${m.role.uppercase()}: ${m.text} (status=${m.status})\n")
            }
            val file = File(getApplication<Application>().cacheDir, "droidvoice_export_${System.currentTimeMillis()}.txt")
            file.writeText(content.toString())
            file.absolutePath
        } catch (e: Exception) {
            null
        }
    }
}
