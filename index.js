import "dotenv/config";
import express from "express";
import axios from "axios";
import cors from "cors";
import session from "express-session";

const app = express();

// CORS 设置，部署后改成你的前端域名（例如 https://your-frontend.vercel.app）
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5174",
    credentials: true,
  })
);

// Session 设置
app.use(
  session({
    secret: process.env.SESSION_SECRET || "bgm_secret",
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: process.env.NODE_ENV === "production", // 生产用 https + true
      sameSite: "lax",
    },
  })
);

// 从环境变量读取
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;

app.get("/callback", async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).send("没有 code 参数");

  try {
    const form = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      code: String(code),
      redirect_uri: REDIRECT_URI,
    });

    const tokenRes = await axios.post(
      "https://bgm.tv/oauth/access_token",
      form.toString(),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token, user_id } = tokenRes.data;

    // 保存到 session
    req.session.token = access_token;
    req.session.user_id = user_id;

    // 回调后重定向前端
    res.redirect(`${process.env.FRONTEND_URL}/callback-success`);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).send("Token 获取失败");
  }
});

// 前端通过此接口获取 token
app.get("/getToken", (req, res) => {
  if (!req.session.token) return res.status(401).send("未登录");
  res.json({ access_token: req.session.token, user_id: req.session.user_id });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`后端服务已启动: http://localhost:${PORT}`);
});
