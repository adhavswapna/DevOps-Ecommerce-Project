import { useEffect, useState } from "react";
import {
  getPendingProducts,
  approveProduct,
  rejectProduct,
  requestProductChanges,
} from "../api/products";
import type { Product } from "../api/products";

export default function ProductApprovals() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");
      const result = await getPendingProducts();
      setProducts(result);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to load pending products."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleApprove = async (id: string) => {
    if (!window.confirm("Are you sure you want to approve this product?")) {
      return;
    }

    try {
      setProcessingId(id);
      setMessage("");
      await approveProduct(id);
      setMessage("Product approved successfully.");
      await loadProducts();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to approve product.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReview = async (
    id: string,
    action: "reject" | "changes"
  ) => {
    const reason = window.prompt(
      action === "reject"
        ? "Enter the reason for rejecting this product:"
        : "Enter the changes required for this product:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      setError("A reason is required.");
      return;
    }

    try {
      setProcessingId(id);
      setError("");
      setMessage("");

      if (action === "reject") {
        await rejectProduct(id, reason.trim());
        setMessage("Product rejected successfully.");
      } else {
        await requestProductChanges(id, reason.trim());
        setMessage("Changes requested successfully.");
      }

      await loadProducts();
    } catch (err: any) {
      setError(err.response?.data?.message || "Product review failed.");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return <div style={{ padding: 24 }}>Loading pending products...</div>;
  }

  return (
    <div style={{ padding: 24 }}>
      <h1>Product Approvals</h1>
      <p>Review products submitted by approved vendors.</p>

      {message && (
        <p style={{ color: "green" }}>{message}</p>
      )}

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {products.length === 0 ? (
        <p>No products are waiting for approval.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 20,
            marginTop: 20,
          }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: 16,
                background: "#fff",
              }}
            >
              {product.images?.[0]?.url && (
                <img
                  src={product.images[0].url}
                  alt={product.images[0].altText || product.name}
                  style={{
                    width: "100%",
                    height: 180,
                    objectFit: "contain",
                    marginBottom: 12,
                  }}
                />
              )}

              <h3>{product.name}</h3>

              <p>{product.description || "No description provided."}</p>

              <p>
                <strong>Price:</strong> ₹{product.price}
              </p>

              <p>
                <strong>Stock:</strong> {product.stock}
              </p>

              <p>
                <strong>Category:</strong>{" "}
                {product.category?.name || "Not specified"}
              </p>

              <p>
                <strong>Status:</strong> {product.status}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: 16,
                }}
              >
                <button
                  disabled={processingId === product.id}
                  onClick={() => handleApprove(product.id)}
                >
                  Approve
                </button>

                <button
                  disabled={processingId === product.id}
                  onClick={() => handleReview(product.id, "reject")}
                >
                  Reject
                </button>

                <button
                  disabled={processingId === product.id}
                  onClick={() => handleReview(product.id, "changes")}
                >
                  Request Changes
                </button>
              </div>

              {processingId === product.id && (
                <p>Processing...</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
