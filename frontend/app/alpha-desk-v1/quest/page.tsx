"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { getApiUrl } from "@/lib/api";
import BonusClaimedModal from "@/app/components/iNEWS/BonusClaimedModal";

interface QuestTier {
  name: string;
  description: string;
  tasks: Array<{
    id: string;
    name: string;
    points: number;
  }>;
  completed: boolean;
}

interface QuestProgress {
  initialized: boolean;
  completed_tasks: string[];
  total_points: number;
  total_points_available: number;
  bonus_claimed: boolean;
  bonus_amount: number;
  tiers: {
    tier_1_social: QuestTier;
    tier_2_engagement: QuestTier;
    tier_3_explore: QuestTier;
  };
  welcome_bonus: number;
}

export default function QuestPage() {
  const router = useRouter();
  const [questData, setQuestData] = useState<QuestProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState<string | null>(null);
  // const [twitterHandle, setTwitterHandle] = useState(""); // REMOVED: Twitter verification disabled
  const [walletEmail, setWalletEmail] = useState("");
  const [claimingBonus, setClaimingBonus] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showBonusModal, setShowBonusModal] = useState(false);

  useEffect(() => {
    fetchQuestStatus();
  }, []);

  const fetchQuestStatus = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/quest/status`, {
        withCredentials: true
      });
      setQuestData(response.data);
      setLoading(false);
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push("/news/auth?redirect=/news/quest");
      } else {
        setError("Failed to load quest data");
        setLoading(false);
      }
    }
  };

  const completeTask = async (taskId: string) => {
    try {
      setError("");
      setSuccess("");
      setActiveTask(taskId);

      // Handle tier 3 explore tasks - open in new tab and mark complete
      if (taskId === "check_market") {
        window.open("/news/markets", "_blank");
      } else if (taskId === "view_threads") {
        window.open("/news/threads", "_blank");
      } else if (taskId === "join_telegram") {
        // Open both Telegram links in new tabs
        window.open("https://t.me/interchained_itc", "_blank");
        window.open("https://t.me/elarawallet", "_blank");
      }

      const payload: any = { task_id: taskId };
      
      // REMOVED: Twitter verification disabled
      // if (taskId === "twitter_follow" && twitterHandle) {
      //   payload.twitter_handle = twitterHandle;
      // }
      
      if (taskId === "wallet_email" && walletEmail) {
        payload.wallet_email = walletEmail;
      }

      const response = await axios.post(`${getApiUrl()}/api/inews/quest/verify-task`, payload, {
        withCredentials: true
      });
      setSuccess(response.data.message);
      
      // Refresh quest status
      await fetchQuestStatus();
      setActiveTask(null);
      // setTwitterHandle(""); // REMOVED: Twitter verification disabled
      setWalletEmail("");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Task verification failed");
      setActiveTask(null);
    }
  };

  const claimBonus = async () => {
    try {
      setError("");
      setSuccess("");
      setClaimingBonus(true);

      const response = await axios.post(`${getApiUrl()}/api/inews/quest/claim-bonus`, {
        // twitter_handle: twitterHandle || undefined // REMOVED: Twitter verification disabled
      }, {
        withCredentials: true
      });
      
      setSuccess(response.data.message);
      await fetchQuestStatus();
      
      // Show EPIC celebration modal!
      setShowBonusModal(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Bonus claim failed");
    } finally {
      setClaimingBonus(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}>
        <div style={{
          fontSize: "20px",
          fontWeight: "600",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent"
        }}>
          Loading Quest...
        </div>
      </div>
    );
  }

  if (!questData) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "24px", fontWeight: "700", marginBottom: "16px" }}>
            Quest Not Found
          </div>
          <button
            onClick={() => router.push("/news")}
            style={{
              padding: "12px 32px",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              border: "none",
              borderRadius: "8px",
              color: "#fff",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const completionPercentage = (questData.total_points / questData.total_points_available) * 100;
  const allTiersComplete = Object.values(questData.tiers).every(tier => tier.completed);

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%)",
      padding: "40px 20px",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    }}>
      <div style={{
        maxWidth: "1200px",
        margin: "0 auto"
      }}>
        {/* Header */}
        <div style={{
          background: "linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)",
          border: "1px solid rgba(102, 126, 234, 0.3)",
          borderRadius: "16px",
          padding: "32px",
          marginBottom: "32px",
          boxShadow: "0 0 40px rgba(102, 126, 234, 0.15)"
        }}>
          <h1 style={{
            fontSize: "36px",
            fontWeight: "800",
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            marginBottom: "8px",
            textAlign: "center"
          }}>
            Welcome to iNEWS
          </h1>
          <p style={{
            fontSize: "18px",
            color: "rgba(255, 255, 255, 0.7)",
            textAlign: "center",
            marginBottom: "8px"
          }}>
            Complete all quests to claim your ${questData.welcome_bonus.toFixed(2)} USDx welcome bonus
          </p>
          <p style={{
            fontSize: "14px",
            color: "rgba(16, 185, 129, 0.8)",
            textAlign: "center",
            marginBottom: "24px",
            fontWeight: "500"
          }}>
            💰 USDx is iNEWS platform currency - use it for tips, subscriptions, hosting & more!
          </p>

          {/* Progress Bar */}
          <div style={{
            width: "100%",
            height: "8px",
            background: "rgba(255, 255, 255, 0.1)",
            borderRadius: "999px",
            overflow: "hidden",
            marginBottom: "16px"
          }}>
            <div style={{
              width: `${completionPercentage}%`,
              height: "100%",
              background: "linear-gradient(90deg, #667eea 0%, #764ba2 100%)",
              transition: "width 0.5s ease",
              boxShadow: "0 0 20px rgba(102, 126, 234, 0.6)"
            }} />
          </div>

          {/* Stats Row */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginTop: "24px"
          }}>
            <div style={{
              background: "rgba(102, 126, 234, 0.1)",
              borderRadius: "12px",
              padding: "16px",
              textAlign: "center"
            }}>
              <div style={{ fontSize: "32px", fontWeight: "800", color: "#667eea" }}>
                {questData.total_points}
              </div>
              <div style={{ fontSize: "14px", color: "rgba(255, 255, 255, 0.6)" }}>
                Points Earned
              </div>
            </div>
            <div style={{
              background: "rgba(118, 75, 162, 0.1)",
              borderRadius: "12px",
              padding: "16px",
              textAlign: "center"
            }}>
              <div style={{ fontSize: "32px", fontWeight: "800", color: "#764ba2" }}>
                {questData.completed_tasks?.length || 0}
              </div>
              <div style={{ fontSize: "14px", color: "rgba(255, 255, 255, 0.6)" }}>
                Tasks Completed
              </div>
            </div>
            <div style={{
              background: "rgba(16, 185, 129, 0.1)",
              borderRadius: "12px",
              padding: "16px",
              textAlign: "center"
            }}>
              <div style={{ fontSize: "32px", fontWeight: "800", color: "#10b981", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                <span>${questData.welcome_bonus.toFixed(2)}</span>
                <span style={{ fontSize: "18px", color: "#10b981", opacity: 0.9 }}>USDx</span>
              </div>
              <div style={{ fontSize: "14px", color: "rgba(255, 255, 255, 0.6)" }}>
                Welcome Bonus
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "12px",
            padding: "16px",
            marginBottom: "24px",
            color: "#ef4444",
            fontSize: "14px"
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            background: "rgba(16, 185, 129, 0.1)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: "12px",
            padding: "16px",
            marginBottom: "24px",
            color: "#10b981",
            fontSize: "14px"
          }}>
            {success}
          </div>
        )}

        {/* Quest Tiers */}
        {Object.entries(questData.tiers).map(([tierId, tier]) => (
          <div key={tierId} style={{
            background: tier.completed 
              ? "rgba(16, 185, 129, 0.1)" 
              : "rgba(255, 255, 255, 0.05)",
            border: tier.completed 
              ? "1px solid rgba(16, 185, 129, 0.3)" 
              : "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "16px",
            padding: "24px",
            marginBottom: "24px",
            transition: "all 0.3s ease"
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px"
            }}>
              <div>
                <h2 style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color: "#fff",
                  marginBottom: "4px"
                }}>
                  {tier.name}
                </h2>
                <p style={{
                  fontSize: "14px",
                  color: "rgba(255, 255, 255, 0.6)"
                }}>
                  {tier.description}
                </p>
              </div>
              {tier.completed && (
                <div style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  background: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "24px",
                  boxShadow: "0 0 20px rgba(16, 185, 129, 0.6)"
                }}>
                  ✓
                </div>
              )}
            </div>

            {/* Tasks */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {tier.tasks.map((task) => {
                const isCompleted = questData.completed_tasks?.includes(task.id) || false;
                const isActive = activeTask === task.id;

                return (
                  <div key={task.id} style={{
                    background: isCompleted 
                      ? "rgba(16, 185, 129, 0.1)" 
                      : "rgba(255, 255, 255, 0.05)",
                    borderRadius: "12px",
                    padding: "16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    border: "1px solid rgba(255, 255, 255, 0.1)"
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontSize: "16px",
                        fontWeight: "600",
                        color: "#fff",
                        marginBottom: "4px"
                      }}>
                        {task.name}
                      </div>
                      <div style={{
                        fontSize: "14px",
                        color: "rgba(255, 255, 255, 0.6)"
                      }}>
                        +{task.points} points
                      </div>

                      {/* Special inputs for Wallet task */}
                      {/* REMOVED: Twitter verification disabled (API cost prohibitive)
                      {!isCompleted && task.id === "twitter_follow" && (
                        <input
                          type="text"
                          placeholder="@yourtwitterhandle"
                          value={twitterHandle}
                          onChange={(e) => setTwitterHandle(e.target.value)}
                          style={{
                            marginTop: "12px",
                            width: "100%",
                            maxWidth: "300px",
                            padding: "10px",
                            background: "rgba(255, 255, 255, 0.1)",
                            border: "1px solid rgba(255, 255, 255, 0.2)",
                            borderRadius: "8px",
                            color: "#fff",
                            fontSize: "14px"
                          }}
                        />
                      )}
                      */}

                      {!isCompleted && task.id === "wallet_email" && (
                        <input
                          type="email"
                          placeholder="your@email.com"
                          value={walletEmail}
                          onChange={(e) => setWalletEmail(e.target.value)}
                          style={{
                            marginTop: "12px",
                            width: "100%",
                            maxWidth: "300px",
                            padding: "10px",
                            background: "rgba(255, 255, 255, 0.1)",
                            border: "1px solid rgba(255, 255, 255, 0.2)",
                            borderRadius: "8px",
                            color: "#fff",
                            fontSize: "14px"
                          }}
                        />
                      )}
                    </div>

                    {isCompleted ? (
                      <div style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        background: "#10b981",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "18px"
                      }}>
                        ✓
                      </div>
                    ) : (
                      <button
                        onClick={() => completeTask(task.id)}
                        disabled={isActive}
                        style={{
                          padding: "10px 24px",
                          background: isActive 
                            ? "rgba(102, 126, 234, 0.5)" 
                            : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                          border: "none",
                          borderRadius: "8px",
                          color: "#fff",
                          fontSize: "14px",
                          fontWeight: "600",
                          cursor: isActive ? "not-allowed" : "pointer",
                          transition: "all 0.3s ease"
                        }}
                      >
                        {isActive ? "Verifying..." : "Complete"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Claim Bonus Section */}
        {allTiersComplete && !questData.bonus_claimed && (
          <div style={{
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)",
            border: "2px solid rgba(16, 185, 129, 0.5)",
            borderRadius: "16px",
            padding: "32px",
            textAlign: "center",
            boxShadow: "0 0 60px rgba(16, 185, 129, 0.3)"
          }}>
            <div style={{
              fontSize: "48px",
              fontWeight: "800",
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              marginBottom: "16px"
            }}>
              🎉 Congratulations!
            </div>
            <p style={{
              fontSize: "20px",
              color: "rgba(255, 255, 255, 0.9)",
              marginBottom: "24px"
            }}>
              You've completed all quests! Claim your ${questData.welcome_bonus.toFixed(2)} USDx bonus now.
            </p>
            <button
              onClick={claimBonus}
              disabled={claimingBonus}
              style={{
                padding: "16px 48px",
                background: claimingBonus 
                  ? "rgba(16, 185, 129, 0.5)" 
                  : "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                border: "none",
                borderRadius: "12px",
                color: "#fff",
                fontSize: "20px",
                fontWeight: "700",
                cursor: claimingBonus ? "not-allowed" : "pointer",
                boxShadow: "0 0 30px rgba(16, 185, 129, 0.6)",
                transition: "all 0.3s ease"
              }}
            >
              {claimingBonus ? "Claiming..." : `Claim $${questData.welcome_bonus.toFixed(2)} USDx`}
            </button>
          </div>
        )}

        {/* Bonus Already Claimed */}
        {questData.bonus_claimed && (
          <div style={{
            background: "rgba(16, 185, 129, 0.1)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: "16px",
            padding: "32px",
            textAlign: "center"
          }}>
            <div style={{
              fontSize: "36px",
              fontWeight: "800",
              color: "#10b981",
              marginBottom: "16px"
            }}>
              ✅ Bonus Claimed!
            </div>
            <p style={{
              fontSize: "18px",
              color: "rgba(255, 255, 255, 0.7)",
              marginBottom: "24px"
            }}>
              You've successfully claimed your ${questData.bonus_amount.toFixed(2)} USDx welcome bonus.
            </p>
            <button
              onClick={() => router.push("/news")}
              style={{
                padding: "12px 32px",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                border: "none",
                borderRadius: "8px",
                color: "#fff",
                fontSize: "16px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Go to Dashboard
            </button>
          </div>
        )}

        {/* Footer Spacer - creates scrolling room at bottom */}
        <div style={{ height: "200px" }} />
      </div>

      {/* EPIC Bonus Claimed Modal */}
      <BonusClaimedModal
        isOpen={showBonusModal}
        onClose={() => setShowBonusModal(false)}
        bonusAmount={questData?.welcome_bonus || 20.74}
      />
    </div>
  );
}
