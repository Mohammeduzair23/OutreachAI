package com.outreachai.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/** The single error body shape: {"error": "...", "fields": {"email": "..."}} */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(String error, Map<String, String> fields) {}
