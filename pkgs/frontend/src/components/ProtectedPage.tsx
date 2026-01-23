import { useEffect, useState } from "react";
import { resolveApiBaseUrl } from "../config/runtime-config.js";
import { useAuth } from "../hooks/use-auth.ts";
import { createApiClient } from "../lib/api-client.ts";
import styles from "../styles/ProtectedPage.module.css";
import { TokenDebugPanel } from "./TokenDebugPanel.tsx";

interface ProtectedData {
  message: string;
  user: {
    id: string;
    username: string;
  };
  timestamp: number;
}

interface ProtectedPageProps {
  debugMode?: boolean;
}

export const ProtectedPage = ({ debugMode = false }: ProtectedPageProps) => {
  const { accessToken, refresh, csrfToken } = useAuth();
  const [data, setData] = useState<ProtectedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const apiBaseUrl = resolveApiBaseUrl({
    envValue: import.meta.env.VITE_API_BASE_URL,
    windowOrigin: window.location.origin,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const apiClient = createApiClient({
          baseURL: apiBaseUrl,
          debugMode,
          getAccessToken: () => accessToken,
          getCsrfToken: () => csrfToken,
          refresh,
        });

        const result = await apiClient.get<ProtectedData>("/api/protected");
        setData(result);
      } catch {
        setError("データの取得に失敗しました");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [accessToken, refresh, apiBaseUrl, debugMode, csrfToken]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.loadingContainer}>
            <div className={styles.spinner} />
            <p className={styles.loadingText}>読み込み中...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.errorContainer}>
            <div className={styles.errorIcon}>⚠️</div>
            <div className={styles.errorMessage} role="alert">
              {error}
            </div>
            <p className={styles.errorDetails}>
              ネットワーク接続を確認してください
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.emptyContainer}>
            <div className={styles.emptyIcon}>📭</div>
            <p className={styles.emptyMessage}>データがありません</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 className={styles.title}>保護されたページ</h1>
          <p className={styles.subtitle}>
            認証済みユーザーのみがアクセスできるコンテンツ
          </p>
        </header>

        <div className={styles.card}>
          <div className={styles.dataSection}>
            <div className={styles.dataItem}>
              <span className={styles.dataLabel}>メッセージ</span>
              <span className={styles.dataValue}>{data.message}</span>
            </div>

            <div className={styles.dataItem}>
              <span className={styles.dataLabel}>ユーザー</span>
              <span className={styles.dataValue}>{data.user.username}</span>
            </div>

            <div className={styles.dataItem}>
              <span className={styles.dataLabel}>タイムスタンプ</span>
              <span className={styles.dataValue}>{data.timestamp}</span>
            </div>
          </div>
        </div>

        <TokenDebugPanel debugMode={debugMode} />
      </div>
    </div>
  );
};
