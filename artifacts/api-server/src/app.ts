import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import cookieParser from "cookie-parser";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "subsmart-ai-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }),
);

app.get("/api/auth/login", (req, res) => {
  res.redirect("/__replauthuser");
});

app.get("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

app.get("/api/auth/callback", async (req, res) => {
  try {
    const token = req.query.code as string;
    if (!token) {
      res.redirect("/?error=no_code");
      return;
    }

    const response = await fetch("https://replit.com/api/v0/users/whoami", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      res.redirect("/?error=auth_failed");
      return;
    }

    const userData = await response.json() as any;
    (req.session as any).userId = String(userData.id || userData.userId || "demo-user");
    (req.session as any).name = userData.username || userData.name || "User";
    (req.session as any).email = userData.email || null;
    (req.session as any).avatarUrl = userData.avatarUrl || null;

    res.redirect("/");
  } catch {
    res.redirect("/?error=callback_failed");
  }
});

app.post("/api/auth/demo-login", (req, res) => {
  const { username } = req.body;
  const userId = `demo-${username || "user"}-${Date.now()}`;
  (req.session as any).userId = userId;
  (req.session as any).name = username || "Demo User";
  (req.session as any).email = `${username || "user"}@demo.com`;
  res.json({ success: true, userId });
});

app.use("/api", router);

export default app;
