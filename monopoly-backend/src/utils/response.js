/**
 * 统一响应格式工具
 * 成功: { isSuccess: true, data: {...} }
 * 失败: { isSuccess: false, code: '错误代码', message: '报错信息' }
 */

export const success = (res, data, status = 200) => {
  return res.status(status).json({
    isSuccess: true,
    data: data ?? null
  });
};

export const fail = (res, code, message, status = 400) => {
  return res.status(status).json({
    isSuccess: false,
    code,
    message
  });
};
