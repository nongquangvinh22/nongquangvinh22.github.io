package vn.nongquangvinh.nqvsave

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

data class MediaResult(
    val title: String,
    val author: String,
    val cover: String,
    val videoUrl: String,
    val images: List<String>,
    val musicUrl: String,
    val sourceUrl: String
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val shared = if (intent?.action == Intent.ACTION_SEND) intent.getStringExtra(Intent.EXTRA_TEXT) ?: "" else ""
        setContent { NQVSaveApp(shared) }
    }
}

private val Cyan = Color(0xFF67E8F9)
private val Pink = Color(0xFFF472B6)
private val Violet = Color(0xFFA78BFA)
private val Ink = Color(0xFF070B18)
private val Glass = Color(0xFF151D33)

@Composable
fun NQVSaveApp(sharedText: String) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var link by remember { mutableStateOf(extractUrl(sharedText)) }
    var loading by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("Dán link TikTok hoặc Douyin rồi bấm Tải") }
    var result by remember { mutableStateOf<MediaResult?>(null) }
    var progress by remember { mutableStateOf(-1f) }
    var history by remember { mutableStateOf(loadHistory(context)) }

    fun toast(msg: String) = Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()

    fun resolveAndMaybeDownload(autoDownload: Boolean) {
        val url = extractUrl(link)
        if (url.isBlank()) { toast("Chưa có link"); return }
        link = url
        loading = true; progress = -1f; status = "Đang phân tích link…"
        scope.launch {
            try {
                val r = withContext(Dispatchers.IO) { Resolver.resolve(url) }
                result = r
                status = when {
                    r.images.isNotEmpty() -> "Tìm thấy ${r.images.size} ảnh"
                    r.videoUrl.isNotBlank() -> "Tìm thấy video, sẵn sàng tải"
                    else -> "Không tìm thấy video/ảnh"
                }
                if (autoDownload) {
                    status = "Đang tải về máy…"
                    val saved = withContext(Dispatchers.IO) {
                        Downloader.downloadAll(context, r) { p -> progress = p }
                    }
                    progress = 1f
                    status = "Đã lưu $saved tệp vào Download/NQV Save"
                    history = saveHistory(context, r.title.ifBlank { url })
                    toast("Đã tải xong")
                }
            } catch (e: Exception) {
                status = "Lỗi: ${e.message ?: "không tải được, thử link khác"}"
            } finally { loading = false }
        }
    }

    MaterialTheme(colorScheme = darkColorScheme(primary = Cyan, secondary = Pink, background = Ink, surface = Glass)) {
        Box(
            Modifier.fillMaxSize().background(
                Brush.verticalGradient(listOf(Color(0xFF0B1026), Ink, Color(0xFF160B24)))
            )
        ) {
            // liquid glow blobs
            Box(Modifier.size(280.dp).offset(x = (-90).dp, y = (-70).dp).clip(CircleShape)
                .background(Brush.radialGradient(listOf(Cyan.copy(alpha = .35f), Color.Transparent))))
            Box(Modifier.size(300.dp).align(Alignment.TopEnd).offset(x = 110.dp, y = 40.dp).clip(CircleShape)
                .background(Brush.radialGradient(listOf(Pink.copy(alpha = .32f), Color.Transparent))))

            LazyColumn(
                Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding(),
                contentPadding = PaddingValues(20.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Image(
                            painterResource(R.drawable.nqv_save_logo), null,
                            Modifier.size(64.dp).clip(RoundedCornerShape(18.dp))
                        )
                        Spacer(Modifier.width(14.dp))
                        Column {
                            Text("NQV SAVE", fontSize = 30.sp, fontWeight = FontWeight.Black, color = Color.White)
                            Text("VIDEO • PHOTO • DOUYIN DOWNLOADER", fontSize = 11.sp, color = Cyan, fontWeight = FontWeight.Bold)
                            Text("© Nông Quang Vinh", fontSize = 12.sp, color = Color.White.copy(alpha = .65f))
                        }
                    }
                }
                item {
                    GlassCard {
                        Text("Tải video & ảnh không logo", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color.White)
                        Text("TikTok • Douyin (抖音) • album ảnh • nhạc nền", color = Color.White.copy(alpha = .7f), fontSize = 13.sp)
                        Spacer(Modifier.height(14.dp))
                        OutlinedTextField(
                            value = link, onValueChange = { link = it },
                            modifier = Modifier.fillMaxWidth(),
                            placeholder = { Text("Dán link vào đây…") },
                            leadingIcon = { Icon(Icons.Default.Link, null, tint = Cyan) },
                            trailingIcon = {
                                if (link.isNotEmpty()) IconButton(onClick = { link = "" }) {
                                    Icon(Icons.Default.Close, null, tint = Color.White.copy(alpha = .7f))
                                }
                            },
                            shape = RoundedCornerShape(18.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Cyan, unfocusedBorderColor = Color.White.copy(alpha = .25f),
                                focusedTextColor = Color.White, unfocusedTextColor = Color.White,
                                focusedContainerColor = Color.White.copy(alpha = .06f),
                                unfocusedContainerColor = Color.White.copy(alpha = .06f)
                            ),
                            minLines = 2, maxLines = 3
                        )
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(onClick = {
                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                val text = cm.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString() ?: ""
                                val u = extractUrl(text)
                                if (u.isNotBlank()) { link = u; toast("Đã dán link") } else toast("Bộ nhớ tạm không có link")
                            }, shape = RoundedCornerShape(16.dp), modifier = Modifier.weight(1f)) {
                                Icon(Icons.Default.ContentPaste, null); Spacer(Modifier.width(6.dp)); Text("Dán link")
                            }
                            OutlinedButton(onClick = { resolveAndMaybeDownload(false) }, enabled = !loading,
                                shape = RoundedCornerShape(16.dp), modifier = Modifier.weight(1f)) {
                                Icon(Icons.Default.Search, null); Spacer(Modifier.width(6.dp)); Text("Xem trước")
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        Button(
                            onClick = { resolveAndMaybeDownload(true) }, enabled = !loading,
                            modifier = Modifier.fillMaxWidth().height(58.dp),
                            shape = RoundedCornerShape(18.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent)
                        ) {
                            Box(Modifier.fillMaxSize().clip(RoundedCornerShape(18.dp))
                                .background(Brush.horizontalGradient(listOf(Cyan, Violet, Pink))),
                                contentAlignment = Alignment.Center) {
                                if (loading) CircularProgressIndicator(color = Color.White, modifier = Modifier.size(26.dp))
                                else Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.Download, null, tint = Color.White)
                                    Spacer(Modifier.width(8.dp))
                                    Text("TẢI XUỐNG NGAY", color = Color.White, fontWeight = FontWeight.Black, fontSize = 17.sp)
                                }
                            }
                        }
                        if (progress in 0f..1f) {
                            Spacer(Modifier.height(12.dp))
                            LinearProgressIndicator(progress = { progress }, modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(99.dp)), color = Pink)
                            Text("${(progress * 100).toInt()}%", color = Cyan, fontSize = 12.sp)
                        }
                        Spacer(Modifier.height(8.dp))
                        Text(status, color = Color.White.copy(alpha = .8f), fontSize = 13.sp)
                    }
                }

                result?.let { r ->
                    item {
                        GlassCard {
                            Row {
                                CoverImage(r.cover, Modifier.size(92.dp).clip(RoundedCornerShape(16.dp)))
                                Spacer(Modifier.width(14.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(r.title.ifBlank { "Video TikTok/Douyin" }, color = Color.White,
                                        fontWeight = FontWeight.Bold, maxLines = 3, overflow = TextOverflow.Ellipsis)
                                    if (r.author.isNotBlank()) Text("@${r.author}", color = Cyan, fontSize = 13.sp)
                                    Text(
                                        when {
                                            r.images.isNotEmpty() -> "${r.images.size} ảnh"
                                            r.videoUrl.isNotBlank() -> "Video MP4"
                                            else -> ""
                                        }, color = Pink, fontSize = 13.sp, fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                            Spacer(Modifier.height(12.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                if (r.videoUrl.isNotBlank() || r.images.isNotEmpty()) {
                                    Button(onClick = { resolveAndMaybeDownload(true) }, enabled = !loading,
                                        modifier = Modifier.weight(1f), shape = RoundedCornerShape(14.dp)) {
                                        Icon(Icons.Default.Download, null); Spacer(Modifier.width(6.dp))
                                        Text(if (r.images.isNotEmpty()) "Tải tất cả ảnh" else "Tải video")
                                    }
                                }
                                if (r.musicUrl.isNotBlank()) {
                                    OutlinedButton(onClick = {
                                        loading = true; status = "Đang tải nhạc…"
                                        scope.launch {
                                            try {
                                                withContext(Dispatchers.IO) {
                                                    Downloader.downloadOne(context, r.musicUrl, "NQVSave-nhac-${System.currentTimeMillis()}.mp3", "audio/mpeg") { progress = it }
                                                }
                                                status = "Đã lưu nhạc vào Download/NQV Save"
                                            } catch (e: Exception) { status = "Lỗi tải nhạc: ${e.message}" }
                                            loading = false
                                        }
                                    }, enabled = !loading, shape = RoundedCornerShape(14.dp)) {
                                        Icon(Icons.Default.MusicNote, null); Spacer(Modifier.width(6.dp)); Text("Nhạc")
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Feature(Icons.Default.PlayCircle, "Video HD", Modifier.weight(1f))
                        Feature(Icons.Default.PhotoLibrary, "Album ảnh", Modifier.weight(1f))
                        Feature(Icons.Default.Bolt, "Không logo", Modifier.weight(1f))
                    }
                }

                if (history.isNotEmpty()) {
                    item { Text("Đã tải gần đây", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp) }
                    items(history.take(8)) { h ->
                        GlassCard(compact = true) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.CheckCircle, null, tint = Cyan)
                                Spacer(Modifier.width(10.dp))
                                Text(h, color = Color.White.copy(alpha = .85f), maxLines = 2, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }

                item {
                    GlassCard {
                        Text("Cách dùng", color = Color.White, fontWeight = FontWeight.Bold)
                        Text("1. Mở TikTok/Douyin, bấm Chia sẻ → Sao chép liên kết (hoặc Chia sẻ sang NQV Save).\n2. Dán link vào app.\n3. Bấm Tải xuống ngay — file lưu trong Download/NQV Save.",
                            color = Color.White.copy(alpha = .75f), fontSize = 13.sp)
                        Spacer(Modifier.height(10.dp))
                        Text("NQV Save v1.0.0 • © Nông Quang Vinh", color = Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        Text("Tham khảo dự án mã nguồn mở Douyin_TikTok_Download_API của Evil0ctal (Apache License 2.0). Chỉ tải nội dung bạn có quyền sử dụng.",
                            color = Color.White.copy(alpha = .55f), fontSize = 11.sp)
                    }
                }
            }
        }
    }
}

@Composable
fun GlassCard(compact: Boolean = false, content: @Composable ColumnScope.() -> Unit) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp))
            .background(Color.White.copy(alpha = .07f))
            .border(1.dp, Brush.horizontalGradient(listOf(Cyan.copy(alpha = .45f), Pink.copy(alpha = .45f))), RoundedCornerShape(26.dp))
            .padding(if (compact) 14.dp else 20.dp),
        content = content
    )
}

@Composable
fun Feature(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, modifier: Modifier) {
    Column(
        modifier.clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = .07f))
            .border(1.dp, Color.White.copy(alpha = .18f), RoundedCornerShape(20.dp)).padding(14.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Icon(icon, null, tint = Cyan, modifier = Modifier.size(28.dp))
        Spacer(Modifier.height(6.dp))
        Text(label, color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
    }
}

@Composable
fun CoverImage(url: String, modifier: Modifier) {
    var bmp by remember(url) { mutableStateOf<Bitmap?>(null) }
    LaunchedEffect(url) {
        if (url.isNotBlank()) bmp = withContext(Dispatchers.IO) {
            try { Net.getBytes(url).let { BitmapFactory.decodeByteArray(it, 0, it.size) } } catch (_: Exception) { null }
        }
    }
    Box(modifier.background(Color.White.copy(alpha = .08f)), contentAlignment = Alignment.Center) {
        val b = bmp
        if (b != null) Image(b.asImageBitmap(), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        else Icon(Icons.Default.PlayCircle, null, tint = Cyan, modifier = Modifier.size(40.dp))
    }
}

fun extractUrl(text: String): String {
    val m = Regex("""https?://[^\s"'<>]+""").find(text) ?: return ""
    return m.value.trimEnd(')', ']', ',', '.')
}

private fun loadHistory(context: Context): List<String> =
    context.getSharedPreferences("nqvsave", Context.MODE_PRIVATE).getString("history", "")
        ?.split("\n")?.filter { it.isNotBlank() } ?: emptyList()

private fun saveHistory(context: Context, item: String): List<String> {
    val list = (listOf(item.replace("\n", " ")) + loadHistory(context)).distinct().take(30)
    context.getSharedPreferences("nqvsave", Context.MODE_PRIVATE).edit()
        .putString("history", list.joinToString("\n")).apply()
    return list
}

object Net {
    const val UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36"
    fun open(url: String, referer: String = "https://www.tiktok.com/"): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 20000; c.readTimeout = 60000
        c.instanceFollowRedirects = true
        c.setRequestProperty("User-Agent", UA)
        c.setRequestProperty("Referer", referer)
        c.setRequestProperty("Accept-Language", "vi-VN,vi;q=0.9,en;q=0.8,zh-CN;q=0.7")
        return c
    }
    fun getString(url: String, referer: String = "https://www.tiktok.com/"): String {
        val c = open(url, referer)
        val code = c.responseCode
        val stream = if (code in 200..399) c.inputStream else c.errorStream
        val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
        if (code !in 200..399) throw Exception("Máy chủ trả lỗi $code")
        return text
    }
    fun getBytes(url: String): ByteArray = open(url).inputStream.use { it.readBytes() }
}

object Resolver {
    fun resolve(url: String): MediaResult {
        // 1) API phân giải công khai (video không watermark / album ảnh)
        try {
            val api = "https://www.tikwm.com/api/?url=" + URLEncoder.encode(url, "UTF-8") + "&hd=1"
            val json = JSONObject(Net.getString(api))
            val data = json.optJSONObject("data")
            if (data != null) {
                val images = mutableListOf<String>()
                data.optJSONArray("images")?.let { arr ->
                    for (i in 0 until arr.length()) arr.optString(i).takeIf { it.startsWith("http") }?.let { images.add(it) }
                }
                val video = data.optString("hdplay").ifBlank { data.optString("play") }
                if (video.isNotBlank() || images.isNotEmpty()) {
                    return MediaResult(
                        title = data.optString("title"),
                        author = data.optJSONObject("author")?.optString("unique_id")
                            ?: data.optJSONObject("author")?.optString("nickname") ?: "",
                        cover = data.optString("cover").ifBlank { data.optString("origin_cover") },
                        videoUrl = if (images.isEmpty()) video else "",
                        images = images,
                        musicUrl = data.optJSONObject("music_info")?.optString("play") ?: data.optString("music"),
                        sourceUrl = url
                    )
                }
            }
        } catch (_: Exception) { /* thử cách trực tiếp */ }

        // 2) Phân tích trực tiếp trang chia sẻ TikTok/Douyin
        val isDouyin = url.contains("douyin") || url.contains("iesdouyin")
        val html = Net.getString(url, if (isDouyin) "https://www.douyin.com/" else "https://www.tiktok.com/")
        fun unescape(s: String) = s.replace("\\u002F", "/").replace("\\/", "/").replace("&amp;", "&")
        fun find(vararg keys: String): String {
            for (k in keys) {
                val m = Regex(""""$k"\s*:\s*"(https?[^"]+)"""").find(html)
                if (m != null) return unescape(m.groupValues[1])
            }
            return ""
        }
        val video = find("playAddr", "downloadAddr", "play_addr")
        val images = Regex(""""(?:imagePost|images)"[\s\S]{0,4000}?"urlList"\s*:\s*\[\s*"(https?[^"]+)"""")
            .findAll(html).map { unescape(it.groupValues[1]) }.distinct().toList()
        val title = Regex(""""(?:desc|title)"\s*:\s*"([^"]{1,200})"""").find(html)?.groupValues?.get(1) ?: ""
        val cover = find("cover", "originCover", "dynamicCover")
        if (video.isBlank() && images.isEmpty())
            throw Exception("Không đọc được link này (video riêng tư hoặc nền tảng đã đổi). Thử link công khai khác.")
        return MediaResult(title, "", cover, if (images.isEmpty()) video else "", images, "", url)
    }
}

object Downloader {
    fun downloadAll(context: Context, r: MediaResult, onProgress: (Float) -> Unit): Int {
        val stamp = System.currentTimeMillis()
        var count = 0
        if (r.images.isNotEmpty()) {
            r.images.forEachIndexed { i, img ->
                downloadOne(context, img, "NQVSave-$stamp-${i + 1}.jpg", "image/jpeg") { p ->
                    onProgress((i + p) / r.images.size)
                }
                count++
            }
        } else if (r.videoUrl.isNotBlank()) {
            downloadOne(context, r.videoUrl, "NQVSave-$stamp.mp4", "video/mp4", onProgress)
            count = 1
        }
        return count
    }

    fun downloadOne(context: Context, url: String, name: String, mime: String, onProgress: (Float) -> Unit) {
        val isDouyin = url.contains("douyin") || url.contains("byte") || url.contains("snssdk")
        val conn = Net.open(url, if (isDouyin) "https://www.douyin.com/" else "https://www.tiktok.com/")
        if (conn.responseCode !in 200..399) throw Exception("Tải lỗi ${conn.responseCode}")
        val total = conn.contentLengthLong
        val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, name)
            put(MediaStore.Downloads.MIME_TYPE, mime)
            put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/NQV Save")
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val uri: Uri = context.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: throw Exception("Không tạo được tệp")
        try {
            context.contentResolver.openOutputStream(uri)?.use { out ->
                conn.inputStream.use { input ->
                    val buf = ByteArray(64 * 1024)
                    var done = 0L
                    while (true) {
                        val n = input.read(buf)
                        if (n <= 0) break
                        out.write(buf, 0, n); done += n
                        if (total > 0) onProgress((done.toFloat() / total).coerceIn(0f, 1f))
                    }
                }
            } ?: throw Exception("Không ghi được tệp")
            values.clear(); values.put(MediaStore.Downloads.IS_PENDING, 0)
            context.contentResolver.update(uri, values, null, null)
            onProgress(1f)
        } catch (e: Exception) {
            try { context.contentResolver.delete(uri, null, null) } catch (_: Exception) {}
            throw e
        }
    }
}
