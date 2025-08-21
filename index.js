import express from "express";
import axios from "axios";
import cors from "cors";
import session from "express-session";

const app = express();
app.use(
  cors({
    origin: "http://localhost:5174",
    credentials: true,
  })
);

app.use(
  session({
    secret: "bgm_secret",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // 开发环境可 false，生产用 true
  })
);

const CLIENT_ID = "bgm443768a588ea35fa5";
const CLIENT_SECRET = "4fe5df480adf172d4530c6c053f3d86b";
const REDIRECT_URI = "http://localhost:3000/callback";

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

    const { access_token, refresh_token, user_id } = tokenRes.data;
    // 保存到 session
    req.session.token = access_token;
    req.session.user_id = user_id;

    // 重定向前端，不带 token
    res.redirect("http://localhost:5174/callback-success");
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

app.listen(3000, () => {
  console.log("后端服务已启动: http://localhost:3000");
});
