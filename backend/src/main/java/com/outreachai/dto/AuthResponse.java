package com.outreachai.dto;

import java.util.UUID;

public record AuthResponse(String token, UUID id, String name, String email) {}
