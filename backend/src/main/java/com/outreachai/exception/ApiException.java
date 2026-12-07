package com.outreachai.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {
    private final HttpStatus status;

    private ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }

    public static ApiException badRequest(String m)      { return new ApiException(HttpStatus.BAD_REQUEST, m); }
    public static ApiException unauthorized(String m)    { return new ApiException(HttpStatus.UNAUTHORIZED, m); }
    public static ApiException conflict(String m)        { return new ApiException(HttpStatus.CONFLICT, m); }
    public static ApiException payloadTooLarge(String m) { return new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, m); }
    public static ApiException unprocessable(String m)   { return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, m); }
    public static ApiException notFound(String m)           { return new ApiException(HttpStatus.NOT_FOUND, m); }
    public static ApiException badGateway(String m)         { return new ApiException(HttpStatus.BAD_GATEWAY, m); }
    public static ApiException serviceUnavailable(String m) { return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, m); }
}
