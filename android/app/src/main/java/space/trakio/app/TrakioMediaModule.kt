package space.trakio.app

import android.app.Activity
import android.content.Intent
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.media.AudioAttributes
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.Build
import android.os.ParcelFileDescriptor
import android.util.Base64
import com.facebook.react.bridge.*
import java.io.File

class TrakioMediaModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private var picker: Promise? = null
    private var recorder: MediaRecorder? = null
    private var recording: File? = null
    private var player: MediaPlayer? = null
    private var playbackFile: File? = null
    private val listener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != 4098) return
            val pending = picker ?: return
            picker = null
            if (resultCode != Activity.RESULT_OK || data?.data == null) { pending.resolve(null); return }
            try {
                val uri = data.data!!
                val file = File.createTempFile("receipt-", ".pdf", context.cacheDir)
                try {
                    context.contentResolver.openInputStream(uri)!!.use { input ->
                        file.outputStream().use { input.copyTo(it) }
                    }
                } catch (error: Exception) {
                    file.delete()
                    throw error
                }
                val map = Arguments.createMap()
                map.putString("uri", "file://${file.absolutePath}")
                map.putString("name", "receipt.pdf")
                map.putString("type", "application/pdf")
                pending.resolve(map)
            } catch (e: Exception) { pending.reject("PDF_PICK", e) }
        }
    }
    init { context.addActivityEventListener(listener) }
    override fun getName() = "TrakioMedia"

    @ReactMethod fun pdfPageCount(path: String, promise: Promise) {
        try {
            ParcelFileDescriptor.open(File(path), ParcelFileDescriptor.MODE_READ_ONLY).use { descriptor ->
                PdfRenderer(descriptor).use { renderer -> promise.resolve(renderer.pageCount) }
            }
        } catch (e: Exception) { promise.reject("PDF_READ", e) }
    }

    @ReactMethod fun renderPdfPage(path: String, index: Int, promise: Promise) {
        try {
            ParcelFileDescriptor.open(File(path), ParcelFileDescriptor.MODE_READ_ONLY).use { descriptor ->
                PdfRenderer(descriptor).use { renderer ->
                    if (index < 0 || index >= renderer.pageCount) {
                        promise.reject("PDF_PAGE", "Page is out of range")
                        return
                    }
                    renderer.openPage(index).use { page ->
                        val scale = minOf(1200f / page.width, 2000f / page.height)
                        val bitmap = Bitmap.createBitmap(
                            maxOf(1, (page.width * scale).toInt()),
                            maxOf(1, (page.height * scale).toInt()),
                            Bitmap.Config.ARGB_8888
                        )
                        // Use a unique path so an old preview cannot delete a reopened page.
                        val output = File.createTempFile("trakio-pdf-", ".png", context.cacheDir)
                        try {
                            Canvas(bitmap).drawColor(Color.WHITE)
                            page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                            output.outputStream().use {
                                check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
                            }
                            promise.resolve("file://${output.absolutePath}")
                        } catch (error: Exception) {
                            output.delete()
                            throw error
                        } finally {
                            bitmap.recycle()
                        }
                    }
                }
            }
        } catch (e: Exception) { promise.reject("PDF_RENDER", e) }
    }

    @ReactMethod fun pickPdf(promise: Promise) {
        val activity = currentActivity ?: run { promise.reject("NO_ACTIVITY", "No active screen"); return }
        picker = promise
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/pdf"
        }
        activity.startActivityForResult(intent, 4098)
    }

    @ReactMethod fun startRecording(promise: Promise) {
        try {
            if (recorder != null) { promise.reject("RECORDING", "Already recording"); return }
            val file = File.createTempFile("voice-", ".m4a", context.cacheDir)
            val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(context) else @Suppress("DEPRECATION") MediaRecorder()
            r.setAudioSource(MediaRecorder.AudioSource.MIC)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioEncodingBitRate(24000)
            r.setAudioSamplingRate(16000)
            r.setOutputFile(file.absolutePath)
            r.prepare()
            r.start()
            recorder = r
            recording = file
            promise.resolve(true)
        } catch (e: Exception) { recorder?.release(); recorder = null; promise.reject("RECORD", e) }
    }

    @ReactMethod fun stopRecording(promise: Promise) {
        val r = recorder ?: run { promise.reject("RECORD", "Not recording"); return }
        recorder = null
        try {
            r.stop()
            r.release()
            val file = recording!!
            val data = Base64.encodeToString(file.readBytes(), Base64.NO_WRAP)
            file.delete()
            recording = null
            promise.resolve(data)
        } catch (e: Exception) { r.release(); promise.reject("RECORD", e) }
    }

    @ReactMethod fun recordingLevel(promise: Promise) {
        try {
            promise.resolve(recorder?.maxAmplitude ?: 0)
        } catch (e: Exception) { promise.reject("RECORD_LEVEL", e) }
    }

    @ReactMethod fun cancelRecording(promise: Promise) {
        try { recorder?.stop() } catch (_: Exception) {}
        recorder?.release(); recorder = null
        recording?.delete(); recording = null
        promise.resolve(true)
    }

    @ReactMethod fun playVoice(base64: String, promise: Promise) {
        try {
            player?.release()
            playbackFile?.delete()
            val file = File.createTempFile("voice-play-", ".m4a", context.cacheDir)
            file.writeBytes(Base64.decode(base64, Base64.DEFAULT))
            val p = MediaPlayer()
            p.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            p.setVolume(1f, 1f)
            p.setDataSource(file.absolutePath)
            p.setOnCompletionListener { it.release(); file.delete(); player = null; playbackFile = null }
            p.prepare(); p.start(); player = p; playbackFile = file
            promise.resolve(p.duration)
        } catch (e: Exception) { promise.reject("PLAY", e) }
    }

    @ReactMethod fun pauseVoice(promise: Promise) {
        player?.pause()
        promise.resolve(true)
    }

    @ReactMethod fun resumeVoice(promise: Promise) {
        val p = player ?: run { promise.resolve(false); return }
        p.start()
        promise.resolve(true)
    }

    @ReactMethod fun voicePosition(promise: Promise) {
        val p = player
        promise.resolve(if (p == null) -1 else p.currentPosition)
    }
}
