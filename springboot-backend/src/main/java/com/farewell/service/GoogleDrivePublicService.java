package com.farewell.service;

import com.farewell.model.MemoryItem;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoField;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class GoogleDrivePublicService {

    private static final Pattern FOLDER_URL_PATTERN = Pattern.compile("/folders/([a-zA-Z0-9_-]{10,120})");
    private static final Pattern ID_PARAM_PATTERN = Pattern.compile("[?&]id=([a-zA-Z0-9_-]{10,120})");
    private static final Pattern RAW_ID_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{10,120}$");
    private static final Pattern YEAR_PATTERN = Pattern.compile("\\b(19\\d{2}|20\\d{2})\\b");
    private static final Pattern VIDEO_EXT = Pattern.compile("\\.(mp4|webm|mov|m4v|avi|mkv)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern IMAGE_EXT = Pattern.compile("\\.(jpg|jpeg|png|webp|gif|bmp|avif|heic)$", Pattern.CASE_INSENSITIVE);

    private static final List<DateTimeFormatter> DATE_FORMATTERS = List.of(
            formatter("MMM d, yyyy"),
            formatter("d MMM yyyy"),
            formatter("yyyy-MM-dd"),
            formatter("M/d/yyyy"),
            formatter("M/d/yy"),
            formatterDefaultYear("MMM d"),
            formatterDefaultYear("d MMM")
    );

    private final HttpClient httpClient = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NORMAL)
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    private static DateTimeFormatter formatter(String pattern) {
        return new DateTimeFormatterBuilder()
                .parseCaseInsensitive()
                .appendPattern(pattern)
                .toFormatter(Locale.ENGLISH);
    }

    private static DateTimeFormatter formatterDefaultYear(String pattern) {
        return new DateTimeFormatterBuilder()
                .parseCaseInsensitive()
                .appendPattern(pattern)
                .parseDefaulting(ChronoField.YEAR, Year.now().getValue())
                .toFormatter(Locale.ENGLISH);
    }

    public String extractFolderId(String input) {
        if (input == null) return "";
        String trimmed = input.trim();
        if (trimmed.isEmpty()) return "";

        Matcher folderMatcher = FOLDER_URL_PATTERN.matcher(trimmed);
        if (folderMatcher.find()) return folderMatcher.group(1);

        Matcher idMatcher = ID_PARAM_PATTERN.matcher(trimmed);
        if (idMatcher.find()) return idMatcher.group(1);

        if (RAW_ID_PATTERN.matcher(trimmed).matches()) return trimmed;
        return "";
    }

    public List<MemoryItem> fetchPublicFolder(String rawFolderInput, Map<String, Integer> likesMap) throws IOException {
        String folderId = extractFolderId(rawFolderInput);
        if (folderId.isEmpty()) {
            throw new IllegalArgumentException("Please provide a valid public Google Drive Folder ID or sharing URL.");
        }

        String embeddedUrl = "https://drive.google.com/embeddedfolderview?id="
                + URLEncoder.encode(folderId, StandardCharsets.UTF_8) + "#list";

        Document doc = Jsoup.connect(embeddedUrl)
                .userAgent("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
                .header("Accept-Language", "en-US,en;q=0.9")
                .timeout(15000)
                .get();

        String html = doc.html();
        if (doc.location().contains("accounts.google.com") || html.contains("ServiceLogin") || html.contains("Request access")) {
            throw new IllegalStateException("This Google Drive folder is private. Set sharing to 'Anyone with the link (Viewer)'.");
        }

        record SortableMemory(MemoryItem item, LocalDate sortDate) {}

        List<SortableMemory> sortableItems = new ArrayList<>();
        Set<String> seenIds = new HashSet<>();

        Elements entries = doc.select("div.flip-entry[id^=entry-]");
        for (Element entry : entries) {
            String fileId = entry.id().replaceFirst("^entry-", "").trim();
            if (fileId.isEmpty() || seenIds.contains(fileId)) continue;
            if (entry.html().contains("/drive/folders/")) continue;

            Element titleEl = entry.selectFirst(".flip-entry-title");
            String title = titleEl != null ? titleEl.text().trim() : "Memory " + (sortableItems.size() + 1);

            Element modEl = entry.selectFirst(".flip-entry-last-modified");
            String modifiedDate = modEl != null ? modEl.text().trim() : "";

            String mediaType = detectMediaType(title, entry.html());
            if ("other".equals(mediaType)) continue;

            seenIds.add(fileId);

            LocalDate parsedDate = parseModifiedDate(modifiedDate, title);
            String year = String.valueOf(parsedDate.getYear());
            String caption = cleanCaption(title);
            String dateLabel = modifiedDate.isEmpty() ? year : modifiedDate;
            int likes = likesMap.getOrDefault(fileId, 0);

            String encodedId = URLEncoder.encode(fileId, StandardCharsets.UTF_8);
            MemoryItem item = new MemoryItem(
                    fileId,
                    title,
                    caption,
                    year,
                    dateLabel,
                    mediaType,
                    "/api/drive/media/" + encodedId + "?type=" + mediaType,
                    "/api/drive/media/" + encodedId + "?type=image",
                    likes,
                    "google-drive",
                    "https://drive.google.com/file/d/" + fileId + "/view"
            );
            sortableItems.add(new SortableMemory(item, parsedDate));
        }

        sortableItems.sort(Comparator
                .comparing(SortableMemory::sortDate)
                .thenComparing(s -> s.item().title(), String.CASE_INSENSITIVE_ORDER));

        return sortableItems.stream().map(SortableMemory::item).toList();
    }

    public MediaPayload streamMedia(String fileId, String type) throws IOException, InterruptedException {
        if (!RAW_ID_PATTERN.matcher(fileId).matches()) {
            throw new IllegalArgumentException("Invalid file ID");
        }

        boolean isVideo = "video".equalsIgnoreCase(type);
        String encodedId = URLEncoder.encode(fileId, StandardCharsets.UTF_8);
        List<String> candidates = isVideo
                ? List.of("https://drive.google.com/uc?export=download&id=" + encodedId)
                : List.of(
                        "https://drive.google.com/thumbnail?id=" + encodedId + "&sz=w1600",
                        "https://drive.google.com/uc?export=view&id=" + encodedId
                );

        for (String url : candidates) {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36")
                    .timeout(Duration.ofSeconds(20))
                    .GET()
                    .build();

            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                String contentType = response.headers().firstValue("Content-Type").orElse("application/octet-stream");
                if (!isVideo && contentType.contains("text/html")) {
                    continue;
                }
                return new MediaPayload(contentType, response.body());
            }
        }
        throw new IOException("Unable to fetch media from Google Drive");
    }

    private LocalDate parseModifiedDate(String modifiedDate, String title) {
        String clean = modifiedDate == null ? "" : modifiedDate.trim();
        if (!clean.isEmpty()) {
            if (clean.equalsIgnoreCase("yesterday")) {
                return LocalDate.now().minusDays(1);
            }
            if (clean.equalsIgnoreCase("today") || clean.matches("^\\d{1,2}:\\d{2}(?:\\s*[APap][Mm])?$")) {
                return LocalDate.now();
            }

            for (DateTimeFormatter fmt : DATE_FORMATTERS) {
                try {
                    return LocalDate.parse(clean, fmt);
                } catch (DateTimeParseException ignored) {
                    // Try next format
                }
            }

            Matcher yearInMod = YEAR_PATTERN.matcher(clean);
            if (yearInMod.find()) {
                return LocalDate.of(Integer.parseInt(yearInMod.group(1)), 1, 1);
            }
        }

        Matcher yearInTitle = YEAR_PATTERN.matcher(title == null ? "" : title);
        if (yearInTitle.find()) {
            return LocalDate.of(Integer.parseInt(yearInTitle.group(1)), 1, 1);
        }

        return LocalDate.now();
    }

private String detectMediaType(String title, String rawHtml) {
        String lowerTitle = title == null ? "" : title.toLowerCase().trim();
        if (lowerTitle.startsWith("note-") || lowerTitle.matches(".*\\.(txt|json|md|csv|pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar)$")) {
            return "other";
        }
        if (VIDEO_EXT.matcher(title).find()) return "video";
        if (IMAGE_EXT.matcher(title).find()) return "image";
        String lower = rawHtml.toLowerCase();
        if (lower.contains("video")) return "video";
        if (lower.contains("image") || lower.contains("flip-entry-thumb")) return "image";
        return "other";
    }

    private String cleanCaption(String title) {
        String withoutExt = title.replaceFirst("\\.[a-zA-Z0-9]{2,5}$", "").trim();
        String cleaned = withoutExt
                .replaceFirst("(?i)^(?:IMG|DSC|PXL|VID|PHOTO|MEMORY)[_-]?\\d{4,8}[_-]?", "")
                .replaceFirst("^(19\\d{2}|20\\d{2})\\s*[-_–—:.]+\\s*", "")
                .replace("_", " ")
                .replaceAll("\\s+", " ")
                .trim();
        return cleaned.isEmpty() ? withoutExt : cleaned;
    }

    public record MediaPayload(String contentType, byte[] bytes) {}
}