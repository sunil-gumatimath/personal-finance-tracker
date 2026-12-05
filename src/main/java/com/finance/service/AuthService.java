package com.finance.service;

import com.finance.dto.LoginRequest;
import com.finance.dto.PasswordChangeRequest;
import com.finance.dto.RegisterRequest;
import com.finance.model.User;

/** Contract for authentication operations; implemented by {@link com.finance.service.impl.AuthServiceImpl}. */
public interface AuthService {
    User register(RegisterRequest request);

    User login(LoginRequest request);

    void changePassword(Long userId, PasswordChangeRequest request);
}
