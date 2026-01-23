import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/use-auth.ts";
import styles from "../styles/LoginForm.module.css";

interface SignupFormProps {
  onSuccess?: () => void;
}

export const SignupForm = ({ onSuccess }: SignupFormProps) => {
  const { signup } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!username || !password) {
      setError("ユーザー名とパスワードを入力してください");
      return;
    }

    if (password.length < 8) {
      setError("パスワードは8文字以上で入力してください");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await signup(username, password);
      onSuccess?.();
    } catch {
      setError("サインアップに失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>サインアップ</h1>
        <p className={styles.subtitle}>新しいアカウントを作成します</p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="signup-username">
              ユーザー名
            </label>
            <input
              id="signup-username"
              type="text"
              className={styles.input}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={isSubmitting}
              placeholder="demo"
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="signup-password">
              パスワード
            </label>
            <input
              id="signup-password"
              type="password"
              className={styles.input}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isSubmitting}
              placeholder="8文字以上"
            />
            <p className={styles.hint}>※ 8文字以上で入力してください</p>
          </div>
          <button
            type="submit"
            className={`${styles.button} ${isSubmitting ? styles.buttonLoading : ""}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? "作成中..." : "サインアップ"}
          </button>
          {error ? (
            <div className={styles.error} role="alert">
              {error}
            </div>
          ) : null}
        </form>
        <div className={styles.footer}>
          <span className={styles.footerText}>
            既にアカウントをお持ちですか？
          </span>
          <Link className={styles.link} to="/login">
            ログインへ戻る
          </Link>
        </div>
      </div>
    </div>
  );
};
