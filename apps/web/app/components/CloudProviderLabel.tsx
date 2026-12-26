import type { ReactNode } from "react";
import CloudProviderLogo from "./CloudProviderLogo";
import styles from "./CloudProviderLabel.module.css";

type CloudProviderLabelProps = {
  provider: string;
  children: ReactNode;
  size?: number;
};

/** Places a local provider logo beside visible text without changing the label. */
export default function CloudProviderLabel({
  provider,
  children,
  size = 20,
}: CloudProviderLabelProps) {
  return (
    <span className={styles.label}>
      <CloudProviderLogo
        provider={provider}
        className={styles.icon}
        size={size}
      />
      <span className={styles.text}>{children}</span>
    </span>
  );
}
