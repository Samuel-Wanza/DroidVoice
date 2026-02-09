package com.droidvoice.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Mic
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.droidvoice.ChatMessage
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

@Composable
fun ChatScreen(
    messagesFlow: StateFlow<List<ChatMessage>>,
    onSend: (String) -> Unit,
    startListening: () -> Unit,
    onExport: suspend () -> String?,
    onSeen: () -> Unit
) {
    val messages by messagesFlow.collectAsState()
    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()
    var text by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }

    // timestamp formatter
    val formatter = remember {
        DateTimeFormatter.ofPattern("HH:mm").withZone(ZoneId.systemDefault())
    }

    // Filtered messages for simple client-side search
    val filtered = remember(messages, query) {
        if (query.isBlank()) messages else messages.filter { it.text.contains(query, ignoreCase = true) }
    }

    Column(modifier = Modifier.fillMaxSize().background(Color(0xFF020617)).padding(12.dp)) {
        // Top bar: search + export
        val ctx = LocalContext.current
        Row(modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Search messages...") },
                colors = TextFieldDefaults.outlinedTextFieldColors(textColor = Color.White)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Button(onClick = {
                scope.launch {
                    val path = onExport()
                    if (path != null) {
                        android.widget.Toast.makeText(ctx, "Exported to: $path", android.widget.Toast.LENGTH_LONG).show()
                    } else {
                        android.widget.Toast.makeText(ctx, "Export failed", android.widget.Toast.LENGTH_SHORT).show()
                    }
                }
            }) { Text("Export") }
        }

        LazyColumn(modifier = Modifier.weight(1f), state = listState) {
            items(filtered) { m ->
                val isUser = m.role == "user"
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start, verticalAlignment = Alignment.Top) {
                    if (!isUser) {
                        // avatar placeholder
                        Box(modifier = Modifier.size(36.dp).clip(CircleShape).background(Color(0xFF0EA5A4))) {
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                    }
                    Column(horizontalAlignment = if (isUser) Alignment.End else Alignment.Start) {
                        Surface(color = if (isUser) Color(0xFF4F46E5) else Color(0xFF111827), shape = RoundedCornerShape(12.dp), modifier = Modifier.padding(4.dp)) {
                            Text(text = m.text, modifier = Modifier.padding(12.dp), color = Color.White)
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(text = formatter.format(Instant.ofEpochMilli(m.timestamp)), color = Color(0xFF94A3B8), style = MaterialTheme.typography.caption, modifier = Modifier.padding(start = 4.dp))
                            if (isUser) {
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(text = if (m.status == "read") "✓✓" else if (m.status == "delivered") "✓" else "…", color = Color(0xFF94A3B8), style = MaterialTheme.typography.caption)
                            }
                        }
                    }
                    if (isUser) {
                        Spacer(modifier = Modifier.width(8.dp))
                        Box(modifier = Modifier.size(36.dp).clip(CircleShape).background(Color(0xFF4F46E5))) {}
                    }
                }
            }
        }

        LaunchedEffect(messages.size) {
            // scroll to bottom on new message
            if (messages.isNotEmpty()) scope.launch { listState.animateScrollToItem(messages.size - 1) }
            // notify ViewModel that messages were seen (mark read)
            onSeen()
        }

        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            OutlinedTextField(value = text, onValueChange = { text = it }, modifier = Modifier.weight(1f), placeholder = { Text("Type or use mic...") }, colors = TextFieldDefaults.outlinedTextFieldColors(textColor = Color.White))
            IconButton(onClick = { startListening() }) { Icon(Icons.Default.Mic, contentDescription = "Mic", tint = Color.White) }
            Button(onClick = { if (text.isNotBlank()) { onSend(text); text = "" } }, modifier = Modifier.padding(start = 8.dp)) { Text("Send") }
        }
    }
}

