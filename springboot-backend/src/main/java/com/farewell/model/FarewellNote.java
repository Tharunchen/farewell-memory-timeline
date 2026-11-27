package com.farewell.model;

public record FarewellNote(
        String id,
        String author,
        String message,
        String color,
        String createdAt,
        int editCount
) {}