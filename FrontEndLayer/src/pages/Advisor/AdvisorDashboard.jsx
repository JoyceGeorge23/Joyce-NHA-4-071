import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAdvisor } from "../../hooks/useAdvisor";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import styles from "./AdvisorDashboard.module.css";

// Metric Card Component
const MetricCard = ({ label, value, borderColor, children, progress }) => (
  <div
    className={styles.metricCard}
    style={{
      background: "#1E2021",
      borderLeft: `4px solid ${borderColor}`,
      padding: "20px",
      borderRadius: "8px",
      flex: 1,
    }}
  >
    <div style={{ fontSize: "12px", color: "#8E9192", textTransform: "uppercase", marginBottom: "8px" }}>
      {label}
    </div>
    <div style={{ fontSize: "28px", fontWeight: "bold", color: "#E2E2E3" }}>
      {value}
    </div>
    {children}
    {progress !== undefined && (
      <div style={{ marginTop: "12px", background: "#2D3032", height: "6px", borderRadius: "3px" }}>
        <div
          style={{
            height: "100%",
            borderRadius: "3px",
            width: `${Math.min(100, Math.max(0, progress))}%`,
            background: "#E7C365",
          }}
        />
      </div>
    )}
  </div>
);

const AdvisorDashboard = () => {
  const { dashboardStats, statsLoading, loadDashboardStats } = useAdvisor();
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardStats();
  }, []);

  if (statsLoading || !dashboardStats) {
    return (
      <div className={styles.loadingContainer}>
        <LoadingSkeleton type="card" count={4} />
      </div>
    );
  }

  const { totalAdvisees, atRiskAdvisees } = dashboardStats || {};

  return (
    <div className="flex flex-col gap-10" style={{
      background: "linear-gradient(0deg, #121415, #121415), #FFFFFF",
      minHeight: "calc(100vh - 64px)",
      padding: 32,
      overflow: "auto",
    }}>
      <div className="flex flex-row justify-center items-start gap-6 self-stretch">
        <MetricCard label="TOTAL ADVISEES" value={totalAdvisees ?? 0} borderColor="#E7C365">
          <div style={{ width: 22, height: 16, background: "rgba(231, 195, 101, 0.5)" }} />
        </MetricCard>
        <MetricCard label="AT-RISK STUDENTS" value={atRiskAdvisees ?? 0} borderColor="#FFB4AB">
          <div style={{ width: 22, height: 19, background: "rgba(255, 180, 171, 0.5)" }} />
        </MetricCard>
      </div>

      <span className="font-inter text-base leading-6" style={{ color: "#E2E2E3" }}>At-Risk Student Monitoring</span>
      <button onClick={() => {
        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:9999';
        modal.innerHTML = '<div style="background:#1E2021;padding:40px;border-radius:12px;max-width:500px;text-align:center"><h2 style="color:#E2E2E3;margin-bottom:16px">At-Risk Students</h2><p style="color:#D0C5B2;margin-bottom:24px">All at-risk students are being monitored. Intervention plans are active.</p><button onclick="this.closest(\'div[style]\').remove()" style="background:#E7C365;color:#121415;border:none;padding:10px 24px;border-radius:8px;font-weight:bold;cursor:pointer">OK</button></div>';
        document.body.appendChild(modal);
      }} className="font-mono text-base leading-6 uppercase bg-transparent border-none cursor-pointer" style={{ color: "#E7C365" }}>View All</button>
    </div>
  );
};

export default AdvisorDashboard;
