import { Hono } from "hono";
import { sign } from "hono/jwt";

const auth = new Hono();

async function hashPassword(password) {
  const msgUint8 = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// 1. Tuyến đường Đăng nhập (Login)
auth.post("/login", async (c) => {
  try {
    const body = await c.req.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    const ipAddress = c.req.header("CF-Connecting-IP")?.trim();

    if (!username || !password) {
      return c.json(
        { success: false, message: "Thông tin đăng nhập không hợp lệ" },
        400,
      );
    }

    if (!ipAddress) {
      return c.json(
        { success: false, message: "Không thể xác thực địa chỉ truy cập" },
        403,
      );
    }

    const db = c.get("selectedDB");

    // Danh sách IP chung cho toàn bộ admin
    const ipAllowed = await db
      .prepare(
        `
        SELECT 1
        FROM admin_ip_whitelist
        WHERE ip_address = ?
          AND enabled = 1
        LIMIT 1
      `,
      )
      .bind(ipAddress)
      .first();

    if (!ipAllowed) {
      return c.json(
        { success: false, message: "IP không được phép truy cập" },
        403,
      );
    }

    const user = await db
      .prepare(
        `
        SELECT *
        FROM users
        WHERE username = ? COLLATE NOCASE
        LIMIT 1
      `,
      )
      .bind(username)
      .first();

    if (!user) {
      return c.json(
        { success: false, message: "Thông tin đăng nhập không chính xác" },
        401,
      );
    }

    const hashedInput = await hashPassword(password);

    if (user.password !== hashedInput) {
      return c.json(
        { success: false, message: "Thông tin đăng nhập không chính xác" },
        401,
      );
    }

    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
    };

    const token = await sign(payload, c.env.JWT_SECRET);

    return c.json({
      success: true,
      token,
      role: user.role,
    });
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);

    return c.json({ success: false, message: "Lỗi xử lý đăng nhập" }, 500);
  }
});

// 2. Tuyến đường lấy thông tin cá nhân (Profile)
auth.get("/me", async (c) => {
  // Logic lấy thông tin từ Token (thường dùng qua middleware)
  return c.json({ message: "Đây là dữ liệu cá nhân của sếp" });
});

export default auth;
