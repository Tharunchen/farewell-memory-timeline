package com.farewell.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.farewell.model.FarewellConfig;
import com.farewell.model.FarewellNote;
import com.farewell.model.MemoryItem;
import com.farewell.service.GoogleDrivePublicService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class FarewellController {

    private static final int MAX_EDITS = 3;
    private static final String DEFAULT_FOLDER_ID = "1hn3_c_wgBn7XlRGAkSUIW-Dp71dbsAqH";
    private static final String DEFAULT_APPS_SCRIPT_URL =
            "https://script.google.com/macros/s/AKfycbyfPZbELRdvLGfT3YKwUr3-I6BdyrT6hmrNloSk3LwB7STgMA-pqZSIa3oVp7mRRDp-/exec";

    private final GoogleDrivePublicService driveService;
    private final ObjectMapper objectMapper;
    private final String appsScriptUrl;
    private final FarewellConfig config = new FarewellConfig();
    private final List<FarewellNote> notes = new CopyOnWriteArrayList<>();
    private final Map<String, Integer> likes = new ConcurrentHashMap<>();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NORMAL)
            .connectTimeout(Duration.ofSeconds(20))
            .build();

    public FarewellController(
            GoogleDrivePublicService driveService,
            ObjectMapper objectMapper,
            @Value("${DRIVE_FOLDER_ID:" + DEFAULT_FOLDER_ID + "}") String defaultFolderId,
            @Value("${APPS_SCRIPT_URL:" + DEFAULT_APPS_SCRIPT_URL + "}") String appsScriptUrl
    ) {
        this.driveService = driveService;
        this.objectMapper = objectMapper;
        this.appsScriptUrl = (appsScriptUrl == null || appsScriptUrl.isBlank()) ? DEFAULT_APPS_SCRIPT_URL : appsScriptUrl.trim();
        String extracted = driveService.extractFolderId(defaultFolderId);
        this.config.setFolderId(extracted.isEmpty() ? DEFAULT_FOLDER_ID : extracted);
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }

    @GetMapping("/config")
    public FarewellConfig getConfig() {
        return config;
    }

    @PostMapping("/config")
    public FarewellConfig updateConfig(@RequestBody Map<String, String> body) {
        if (body.containsKey("teamName") && !body.get("teamName").isBlank()) {
            config.setTeamName(body.get("teamName").trim());
        }
        if (body.containsKey("honoreeName") && !body.get("honoreeName").isBlank()) {
            config.setHonoreeName(body.get("honoreeName").trim());
        }
        if (body.containsKey("headlineKicker") && !body.get("headlineKicker").isBlank()) {
            config.setHeadlineKicker(body.get("headlineKicker").trim());
        }
        if (body.containsKey("headlineTitle") && !body.get("headlineTitle").isBlank()) {
            config.setHeadlineTitle(body.get("headlineTitle").trim());
        }
        if (body.containsKey("subtitle") && !body.get("subtitle").isBlank()) {
            config.setSubtitle(body.get("subtitle").trim());
        }
        if (body.containsKey("yearsRange") && !body.get("yearsRange").isBlank()) {
            config.setYearsRange(body.get("yearsRange").trim());
        }
        if (body.containsKey("folderId")) {
            config.setFolderId(driveService.extractFolderId(body.get("folderId")));
        }
        return config;
    }

    @GetMapping("/memories")
    public ResponseEntity<?> getMemories(@RequestParam(required = false) String folderId) {
        String target = (folderId != null) ? driveService.extractFolderId(folderId) : config.getFolderId();
        if (target.isEmpty()) {
            return ResponseEntity.ok(Map.of("source", "sample", "folderId", "", "items", List.of()));
        }

        try {
            List<MemoryItem> items = driveService.fetchPublicFolder(target, likes);
            return ResponseEntity.ok(Map.of("source", "google-drive", "folderId", target, "items", items));
        } catch (Exception ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

@PostMapping("/memories/upload")
    public ResponseEntity<?> uploadMemory(
            @RequestBody byte[] rawBytes,
            @RequestHeader(value = "X-File-Name", defaultValue = "memory") String encodedName,
            @RequestHeader(value = "X-Mime-Type", defaultValue = "application/octet-stream") String mimeType,
            @RequestHeader(value = "X-Folder-Id", defaultValue = DEFAULT_FOLDER_ID) String folderHeader
    ) {
        if (rawBytes == null || rawBytes.length == 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "No file received."));
        }

        try {
            String fileName = URLDecoder.decode(encodedName, StandardCharsets.UTF_8);
            String targetFolder = driveService.extractFolderId(folderHeader);
            if (targetFolder.isEmpty()) targetFolder = config.getFolderId();

            Map<String, Object> payload = Map.of(
                    "action", "uploadMedia",
                    "folderId", targetFolder,
                    "fileName", fileName,
                    "mimeType", mimeType,
                    "base64", Base64.getEncoder().encodeToString(rawBytes)
            );

            String responseJson = postToAppsScript(payload);
            if (responseJson.trim().startsWith("<")) {
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                        .body(Map.of("error", "Apps Script returned HTML. Make sure Code.gs is saved and deployed as a New version."));
            }

            Map<String, Object> parsed = objectMapper.readValue(responseJson, new TypeReference<>() {});
            if (parsed.containsKey("error")) {
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(parsed);
            }
            return ResponseEntity.status(HttpStatus.CREATED).body(parsed);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to upload to Google Drive: " + ex.getMessage()));
        }
    }

    @GetMapping("/drive/media/{fileId}")
    public ResponseEntity<byte[]> streamMedia(
            @PathVariable String fileId,
            @RequestParam(defaultValue = "image") String type
    ) {
        try {
            GoogleDrivePublicService.MediaPayload payload = driveService.streamMedia(fileId, type);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(payload.contentType()));
            headers.setAccessControlAllowOrigin("*");
            headers.setCacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic());
            return new ResponseEntity<>(payload.bytes(), headers, HttpStatus.OK);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @PostMapping("/memories/{id}/like")
    public Map<String, Object> likeMemory(@PathVariable String id) {
        int next = likes.merge(id, 1, Integer::sum);
        return Map.of("id", id, "likes", next);
    }

    @GetMapping("/notes")
    public List<FarewellNote> getNotes() {
        syncFromAppsScript();
        return notes;
    }

    @PostMapping("/notes")
    public ResponseEntity<?> addNote(@RequestBody Map<String, String> body) {
        String author = body.getOrDefault("author", "").trim();
        String message = body.getOrDefault("message", "").trim();
        String color = body.getOrDefault("color", "amber").trim();
        if (color.isEmpty()) color = "amber";

        if (author.isEmpty() || message.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please enter both your name and message."));
        }

        FarewellNote note = new FarewellNote(
                "note-" + System.currentTimeMillis(),
                author.substring(0, Math.min(author.length(), 48)),
                message.substring(0, Math.min(message.length(), 280)),
                color,
                Instant.now().toString(),
                0
        );

        try {
            postToAppsScript(Map.of("action", "upsert", "id", note.id(), "note", note));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to save note to Google Drive: " + ex.getMessage()));
        }

        notes.add(note);
        return ResponseEntity.status(HttpStatus.CREATED).body(note);
    }

    @PutMapping("/notes/{id}")
    public ResponseEntity<?> updateNote(@PathVariable String id, @RequestBody Map<String, String> body) {
        String author = body.getOrDefault("author", "").trim();
        String message = body.getOrDefault("message", "").trim();
        String color = body.getOrDefault("color", "amber").trim();
        if (color.isEmpty()) color = "amber";

        if (author.isEmpty() || message.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please enter both your name and message."));
        }

        syncFromAppsScript();
        synchronized (notes) {
            for (int i = 0; i < notes.size(); i++) {
                FarewellNote existing = notes.get(i);
                if (existing.id().equals(id)) {
                    if (existing.editCount() >= MAX_EDITS) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("error", "This note has reached the maximum of 3 edits."));
                    }
                    FarewellNote updated = new FarewellNote(
                            existing.id(),
                            author.substring(0, Math.min(author.length(), 48)),
                            message.substring(0, Math.min(message.length(), 280)),
                            color,
                            existing.createdAt(),
                            existing.editCount() + 1
                    );
                    try {
                        postToAppsScript(Map.of("action", "upsert", "id", updated.id(), "note", updated));
                    } catch (Exception ex) {
                        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                                .body(Map.of("error", "Unable to update note in Google Drive: " + ex.getMessage()));
                    }
                    notes.set(i, updated);
                    return ResponseEntity.ok(updated);
                }
            }
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Note not found."));
    }

    @DeleteMapping("/notes/{id}")
    public ResponseEntity<?> deleteNote(@PathVariable String id) {
        syncFromAppsScript();
        boolean exists = notes.stream().anyMatch(n -> n.id().equals(id));
        if (!exists) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Note not found."));
        }

        try {
            postToAppsScript(Map.of("action", "delete", "id", id));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to delete note from Google Drive: " + ex.getMessage()));
        }

        notes.removeIf(n -> n.id().equals(id));
        return ResponseEntity.ok(Map.of("deleted", id));
    }

    private void syncFromAppsScript() {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(appsScriptUrl))
                    .timeout(Duration.ofSeconds(15))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                List<FarewellNote> fetched = objectMapper.readValue(response.body(), new TypeReference<>() {});
                notes.clear();
                notes.addAll(fetched);
            }
        } catch (Exception ignored) {
            // Keep existing in-memory cache if Apps Script temporarily fails
        }
    }
    private String postToAppsScript(Object payload) throws Exception {
        String json = objectMapper.writeValueAsString(payload);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(appsScriptUrl))
                .header("Content-Type", "text/plain;charset=utf-8")
                .timeout(Duration.ofSeconds(45))
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Apps Script returned HTTP " + response.statusCode());
        }
        return response.body();
    }
}