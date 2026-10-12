"use client";

import { useState } from "react";
import { useLogin } from "@refinedev/core";
import { Alert, Button, Form, Input } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Libre_Baskerville, Reem_Kufi } from "next/font/google";
import { BrandMark } from "@components/brand";
import styles from "./login.module.css";

const kufi = Reem_Kufi({ subsets: ["arabic"], weight: ["700"], display: "swap" });
const serif = Libre_Baskerville({ subsets: ["latin"], weight: ["700"], display: "swap" });

const CARDS = [
  { rank: "A", suit: "♠︎", red: false, cls: styles.c1 },
  { rank: "K", suit: "♥︎", red: true, cls: styles.c2 },
  { rank: "Q", suit: "♣︎", red: false, cls: styles.c3 },
  { rank: "J", suit: "♦︎", red: true, cls: styles.c4 },
];

export default function LoginPage() {
  const { mutate: login, isPending } = useLogin();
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
          setError(err.message || "Login failed");
        },
      },
    );
  };

  return (
    <div className={styles.page}>
      {/* Form (left) */}
      <section className={styles.formSide}>
        <div className={styles.formBox}>
          <div className={styles.mobileBrand}>
            <BrandMark size={40} />
            <span style={{ fontWeight: 700, fontSize: 18 }}>Trix Admin</span>
          </div>

          <h1 className={styles.heading}>Welcome back</h1>
          <p className={styles.sub}>Sign in to manage players, matches and tournaments.</p>

          <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Enter your email" },
                { type: "email", message: "Enter a valid email" },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined style={{ color: "#7F8C86" }} />}
                placeholder="admin@example.com"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[{ required: true, message: "Enter your password" }]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined style={{ color: "#7F8C86" }} />}
                placeholder="Password"
                autoComplete="current-password"
              />
            </Form.Item>

            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

            <Button htmlType="submit" size="large" block loading={isPending} className={styles.submit}>
              Sign In
            </Button>
          </Form>

          <div className={styles.foot}>Administrators only. All actions are recorded in the audit log.</div>
        </div>
      </section>

      {/* Brand panel (right) */}
      <section className={styles.felt} aria-hidden="true">
        <div className={styles.fan}>
          {CARDS.map((c) => (
            <div key={c.rank} className={`${styles.card} ${c.red ? styles.red : ""} ${c.cls}`}>
              <span className={`${styles.rank} ${serif.className}`}>{c.rank}</span>
              <span className={styles.suit}>{c.suit}</span>
              <span className={`${styles.rank} ${styles.rankBottom} ${serif.className}`}>{c.rank}</span>
            </div>
          ))}
        </div>
        <span className={`${styles.wordmark} ${kufi.className}`}>تركس</span>
        <span className={styles.admin}>ADMIN PANEL</span>
        <span className={styles.tagline}>Daily tournaments · Ranking · Play with friends</span>
      </section>
    </div>
  );
}
