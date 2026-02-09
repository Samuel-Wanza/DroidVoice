package com.droidvoice.network

import retrofit2.http.Body
import retrofit2.http.POST
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

data class ParseRequest(val command: String)
data class AdviceRequest(val stepTitle: String, val userQuery: String)

data class ParseResponse(val ok: Boolean, val parsed: Map<String, Any>?)
data class AdviceResponse(val ok: Boolean, val text: String?)

interface BackendApi {
    @POST("/api/parse")
    suspend fun parse(@Body req: ParseRequest): ParseResponse

    @POST("/api/advice")
    suspend fun advice(@Body req: AdviceRequest): AdviceResponse

    companion object Factory {
        // Default to the Android emulator host for local backend. Update as needed.
        private const val BASE_URL = "http://10.0.2.2:3001"

        fun create(): BackendApi {
            val retrofit = Retrofit.Builder()
                .baseUrl(BASE_URL)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
            return retrofit.create(BackendApi::class.java)
        }
    }
}
