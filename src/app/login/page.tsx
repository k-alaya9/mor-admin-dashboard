"use client";

import { useContext, useState } from "react";
import Image from "next/image";
import { useLogin } from "@refinedev/core";
import { Alert, Button, Form, Input } from "antd";
import { LockOutlined, MailOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { BrandMark } from "@components/brand";
import { useT } from "@i18n";
import { ColorModeContext } from "@contexts/color-mode";
import { useLocale } from "@contexts/locale";
import tableCorner from "./table-corner.webp";
import styles from "./login.module.css";

const CORNERS = [styles.topLeft, styles.topRight, styles.bottomLeft, styles.bottomRight];

export default function LoginPage() {
  const { mutate: login, isPending } = useLogin();
  const t = useT();
  const { locale, setLocale } = useLocale();
  const { mode, setMode } = useContext(ColorModeContext);
  const [error, setError] = useState("");

  const onFinish = (values: { email: string; password: string }) => {
    setError("");

    login(
      {
        email: values.email,
        password: values.password,
      },
      {
        onError: (err) => {
          setError(err.message || t("Login failed"));
        },
      },
    );
  };

  return (
    <div className={styles.page}>
      {/* Form */}
      <section className={styles.formSide}>
        <div className={styles.tools}>
          <Button
            type="text"
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            aria-label={locale === "ar" ? t("Switch to English") : t("Switch to Arabic")}
            style={{ fontWeight: 700 }}
          >
            {locale === "ar" ? "EN" : "ع"}
          </Button>
          <Button
            type="text"
            shape="circle"
            aria-label={t("Toggle colour mode")}
            icon={mode === "light" ? <MoonOutlined /> : <SunOutlined />}
            onClick={() => setMode(mode === "light" ? "dark" : "light")}
          />
        </div>
        <div className={styles.formBox}>
          <p className={styles.eyebrow}>{t("Mor Admin")}</p>
          <h1 className={styles.heading}>{t("Welcome back")}</h1>
          <p className={styles.sub}>{t("Sign in to manage players, matches and tournaments.")}</p>

          <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
            <Form.Item
              label={t("Email")}
              name="email"
              rules={[
                { required: true, message: t("Enter your email") },
                { type: "email", message: t("Enter a valid email") },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined className={styles.prefix} />}
                placeholder="admin@example.com"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              label={t("Password")}
              name="password"
              rules={[{ required: true, message: t("Enter your password") }]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined className={styles.prefix} />}
                placeholder={t("Password")}
                autoComplete="current-password"
              />
            </Form.Item>

            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

            <Button type="primary" htmlType="submit" size="large" block loading={isPending} className={styles.submit}>
              {t("Sign In")}
            </Button>
          </Form>

          <div className={styles.foot}>{t("Administrators only. All actions are recorded in the audit log.")}</div>
        </div>
      </section>

      {/* The app's table: the brand card in front of an ace and a king */}
      <section className={styles.table} aria-hidden="true">
        {CORNERS.map((corner) => (
          <Image key={corner} src={tableCorner} alt="" unoptimized priority className={`${styles.corner} ${corner}`} />
        ))}
        <div className={styles.fan}>
          <div className={`${styles.card} ${styles.side} ${styles.ace}`}>
            <span className={styles.index}>
              <span>A</span>
              <span>{"\u2660\uFE0E"}</span>
            </span>
          </div>
          <div className={`${styles.card} ${styles.side} ${styles.king} ${styles.red}`}>
            <span className={styles.index}>
              <span>K</span>
              <span>{"\u2665\uFE0E"}</span>
            </span>
          </div>
          <div className={`${styles.card} ${styles.front}`}>
            <BrandMark disc={false} size="42%" />
            <span className={styles.wordmark}>{t("Mor")}</span>
            <span className={styles.panel} dir={locale === "ar" ? "rtl" : "ltr"}>
              {t("Daily tournaments · Ranking · Play with friends")}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
