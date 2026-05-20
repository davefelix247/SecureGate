export type ApiSuccess<T = undefined> = { ok: true; data?: T };
export type ApiFailure = { ok: false; error: { code: string; message: string } };
export type ApiResponse<T = undefined> = ApiSuccess<T> | ApiFailure;
