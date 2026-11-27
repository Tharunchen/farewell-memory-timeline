package com.farewell.model;

public record MemoryItem(
        String id,
        String title,
        String caption,
        String year,
        String dateLabel,
        String mediaType,
        String url,
        String thumbnailUrl,
        int likes,
        String source,
        String driveUrl
) {}
