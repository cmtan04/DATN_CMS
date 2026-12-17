export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;
export const PASSWORD_RULE_MESSAGE =
  "Mật khẩu tối thiểu 6 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số.";

export const PHONE_REGEX = /^(\+84|0)[0-9]{8,10}$/;
export const PHONE_RULE_MESSAGE =
  "Số điện thoại không đúng định dạng Việt Nam (vd: 0912345678 hoặc +84912345678).";

export const OTP_REGEX = /^\d{6}$/;

export const EMAIL_MAX_LENGTH = 255;
export const FULL_NAME_MAX_LENGTH = 255;
export const PHONE_MAX_LENGTH = 50;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 255;
export const BUSINESS_NAME_MAX_LENGTH = 255;
export const BUSINESS_ADDRESS_MAX_LENGTH = 500;
export const IDENTITY_DOC_URL_MAX_LENGTH = 500;
export const AVATAR_URL_MAX_LENGTH = 500;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const OTP_COOLDOWN_SECONDS = 60;
