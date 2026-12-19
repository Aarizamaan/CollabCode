package com.collabcode.service;

import com.collabcode.exception.RateLimitExceededException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding-window rate limiter keyed by bucket name and user/IP.
 */
@Service
public class RateLimitService {

    private static final long WINDOW_MS = 60_000L;

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public void checkLimit(String bucket, String key, int maxPerMinute) {
        if (maxPerMinute <= 0) return;

        long now = Instant.now().toEpochMilli();
        String compositeKey = bucket + ":" + key;
        Deque<Long> timestamps = buckets.computeIfAbsent(compositeKey, k -> new ArrayDeque<>());

        synchronized (timestamps) {
            while (!timestamps.isEmpty() && now - timestamps.peekFirst() >= WINDOW_MS) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxPerMinute) {
                throw new RateLimitExceededException(
                        "Rate limit exceeded (" + maxPerMinute + " requests per minute). Please wait a moment.");
            }
            timestamps.addLast(now);
        }
    }
}

