export const adminWhitelist = async (c, next) => {
  const path = c.req.path;
  const method = c.req.method.toUpperCase();

  if (path === "/api/admin/login") {
    return next();
  }

  const payload = c.get("jwtPayload");

  if (!payload || (payload.role !== "admin" && payload.role !== "superadmin")) {
    return c.json(
      { success: false, message: "Tài khoản không có quyền admin" },
      403,
    );
  }

  const whitelistDB = c.env.DB_99OK;

  // RoutePath chứa route template như /api/admin/users/:id
  const routePattern = c.req.routePath || path;

  const allowed = await whitelistDB
    .prepare(
      `
      SELECT 1
      FROM admin_route_whitelist
      WHERE enabled = 1
        AND method = ?
        AND route_pattern = ?
      LIMIT 1
    `,
    )
    .bind(method, routePattern)
    .first();

  if (!allowed) {
    await whitelistDB
      .prepare(
        `
        INSERT INTO admin_action_audit
          (username, role, method, route_path, route_pattern, site_id, ip_address, action_result)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'blocked')
      `,
      )
      .bind(
        payload.username || payload.sub || null,
        payload.role,
        method,
        path,
        routePattern,
        c.req.header("X-Site-ID") || null,
        c.req.header("CF-Connecting-IP") || null,
      )
      .run();

    return c.json(
      { success: false, message: "Lệnh admin không nằm trong whitelist" },
      403,
    );
  }

  await whitelistDB
    .prepare(
      `
      INSERT INTO admin_action_audit
        (username, role, method, route_path, route_pattern, site_id, ip_address, action_result)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'allowed')
    `,
    )
    .bind(
      payload.username || payload.sub || null,
      payload.role,
      method,
      path,
      routePattern,
      c.req.header("X-Site-ID") || null,
      c.req.header("CF-Connecting-IP") || null,
    )
    .run();

  return next();
};
export const adminIPWhitelist = async (c, next) => {
  if (c.req.path === "/api/admin/login") {
    return next();
  }

  const ipAddress = c.req.header("CF-Connecting-IP")?.trim();

  if (!ipAddress) {
    return c.json(
      { success: false, message: "Không thể xác thực địa chỉ truy cập" },
      403,
    );
  }

  const rule = await c.env.DB_99OK.prepare(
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

  if (!rule) {
    return c.json(
      { success: false, message: "IP không được phép truy cập" },
      403,
    );
  }

  return next();
};
