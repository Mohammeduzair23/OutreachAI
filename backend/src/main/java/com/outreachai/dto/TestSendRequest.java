package com.outreachai.dto;

/** The user must explicitly confirm they reviewed the draft. There is no recipient field: it is always their own address. */
public record TestSendRequest(boolean reviewed) {}
