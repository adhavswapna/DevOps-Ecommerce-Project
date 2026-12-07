import { useEffect, useMemo, useState } from "react";

import {
  getVendorProducts,
  createProduct,
  uploadProductImage,
  deleteProduct,
  updateProduct,
} from "../api/products";

export default function Products() {
  const [products, setProducts] = useState<any[]>([]);

  // =========================
  // CATEGORIES
  // =========================

  const categories = [
    { id: "cat-beauty", name: "Beauty" },
    { id: "cat-electronics", name: "Electronics" },
    { id: "cat-fashion", name: "Fashion" },
    { id: "cat-home-kitchen", name: "Home" },
  ];

  // =========================
  // PRODUCT FORM
  // =========================

  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    price: "",
    stock: "",
    description: "",
  });

  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  // Edit mode
  const [editingProductId, setEditingProductId] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [deletingProductId, setDeletingProductId] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  // =========================
  // PRICE RANGE FILTER
  // =========================

  const [priceRange, setPriceRange] = useState("all");

  // =========================
  // LOAD PRODUCTS
  // =========================

  const load = async () => {
    try {
      setLoadingProducts(true);
      setError("");

      const data = await getVendorProducts();

      setProducts(data);
    } catch (err) {
      console.error("Failed to load products:", err);
      setError("Unable to load products.");
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    const handleProductNotification = () => {
      void load();
    };

    window.addEventListener(
      "product-notification",
      handleProductNotification
    );

    void load();

    return () => {
      window.removeEventListener(
        "product-notification",
        handleProductNotification
      );
    };
  }, []);

  // =========================
  // PRICE RANGE FILTER
  // =========================

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const price = Number(product.price);

      if (priceRange === "all") return true;

      if (priceRange === "under20") {
        return price < 20000;
      }

      if (priceRange === "20to40") {
        return price >= 20000 && price < 40000;
      }

      if (priceRange === "40to60") {
        return price >= 40000 && price <= 60000;
      }

      if (priceRange === "above60") {
        return price > 60000;
      }

      return true;
    });
  }, [products, priceRange]);

  // =========================
  // HANDLE IMAGE SELECTION
  // =========================

  const handleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) {
      setImage(null);
      setImagePreview("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");

      e.target.value = "";
      setImage(null);
      setImagePreview("");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Image size must be less than 10 MB.");

      e.target.value = "";
      setImage(null);
      setImagePreview("");
      return;
    }

    setImage(file);

    setImagePreview(URL.createObjectURL(file));
  };

  // =========================
  // VALIDATE FORM
  // =========================

  const validateForm = () => {
    if (!form.name.trim()) {
      alert("Product name is required.");
      return false;
    }

    if (!form.categoryId) {
      alert("Please select a category.");
      return false;
    }

    if (
      form.price.trim() === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      alert("Please enter a valid product price.");
      return false;
    }

    if (
      form.stock.trim() === "" ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      alert("Please enter a valid stock quantity.");
      return false;
    }

    return true;
  };

  // =========================
  // RESET FORM
  // =========================

  const resetForm = () => {
    setEditingProductId(null);

    setForm({
      name: "",
      categoryId: "",
      price: "",
      stock: "",
      description: "",
    });

    setImage(null);
    setImagePreview("");
  };

  // =========================
  // CREATE PRODUCT
  // =========================

  const handleCreate = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      let imageUrl = "";

      // Upload image if selected
      if (image) {
        console.log("Uploading product image...");

        const uploadResponse = await uploadProductImage(image);

        imageUrl = uploadResponse?.url;

        if (!imageUrl) {
          throw new Error(
            "Image upload succeeded but no image URL was returned."
          );
        }

        console.log("MinIO image URL:", imageUrl);
      }

      await createProduct({
        name: form.name.trim(),
        categoryId: form.categoryId,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description.trim(),
        images: imageUrl ? [imageUrl] : [],
      });

      alert("Product created successfully!");

      resetForm();

      await load();
    } catch (err: any) {
      console.error("Failed to create product:", err);

      alert(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to create product."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // EDIT PRODUCT
  // =========================

  const handleEdit = (product: any) => {
    setEditingProductId(product.id);

    setForm({
      name: product.name ?? "",
      categoryId:
        product.categoryId ??
        product.category?.id ??
        "",
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      description: product.description ?? "",
    });

    // No new image selected yet
    setImage(null);

    // Display existing image
    setImagePreview(
      product.images?.[0]?.url ?? ""
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =========================
  // UPDATE PRODUCT
  // =========================

  const handleUpdate = async () => {
    if (!editingProductId) return;

    if (!validateForm()) return;

    try {
      setLoading(true);

      const payload: any = {
        name: form.name.trim(),
        categoryId: form.categoryId,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description.trim(),
      };

      // Replace image only if a new image is selected
      if (image) {
        console.log("Uploading replacement image...");

        const uploadResponse = await uploadProductImage(image);

        const imageUrl = uploadResponse?.url;

        if (!imageUrl) {
          throw new Error(
            "Image upload succeeded but no image URL was returned."
          );
        }

        payload.images = [imageUrl];

        console.log("Replacement image URL:", imageUrl);
      }

      // If no new image is selected, images is omitted.
      // Backend will preserve existing images.

      await updateProduct(editingProductId, payload);

      alert("Product updated successfully!");

      resetForm();

      await load();
    } catch (err: any) {
      console.error("Failed to update product:", err);

      alert(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update product."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // CANCEL EDIT
  // =========================

  const handleCancelEdit = () => {
    resetForm();
  };

  // =========================
  // DELETE PRODUCT
  // =========================

  const handleDelete = async (
    productId: string,
    productName: string
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${productName}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingProductId(productId);
      setError("");

      await deleteProduct(productId);

      alert("Product deleted successfully!");

      setProducts((currentProducts) =>
        currentProducts.filter(
          (product) => product.id !== productId
        )
      );

      // Exit edit mode if the edited product is deleted
      if (editingProductId === productId) {
        resetForm();
      }
    } catch (err: any) {
      console.error("Failed to delete product:", err);

      alert(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to delete product."
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  // =========================
  // RENDER
  // =========================

  return (
    <div>
      {/* PAGE TITLE */}

      <h1
        style={{
          fontSize: "28px",
          fontWeight: "bold",
          marginBottom: "20px",
        }}
      >
        My Products
      </h1>

      {/* PRODUCT FORM */}

      <div
        style={{
          background: "white",
          padding: "20px",
          borderRadius: "8px",
          marginBottom: "25px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        }}
      >
        <h2
          style={{
            fontSize: "20px",
            fontWeight: "bold",
            marginBottom: "15px",
          }}
        >
          {editingProductId ? "Edit Product" : "Add Product"}
        </h2>

        <div
          style={{
            display: "grid",
            gap: "12px",
            maxWidth: "600px",
          }}
        >
          {/* PRODUCT NAME */}

          <input
            placeholder="Product Name"
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
              })
            }
            disabled={loading}
            style={{
              padding: "10px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
            }}
          />

          {/* CATEGORY */}

          <select
            value={form.categoryId}
            onChange={(e) =>
              setForm({
                ...form,
                categoryId: e.target.value,
              })
            }
            disabled={loading}
            style={{
              padding: "10px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
              background: "white",
            }}
          >
            <option value="">Select Category</option>

            {categories.map((category) => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.name}
              </option>
            ))}
          </select>

          {/* PRICE */}

          <input
            type="number"
            placeholder="Price"
            value={form.price}
            onChange={(e) =>
              setForm({
                ...form,
                price: e.target.value,
              })
            }
            disabled={loading}
            min="0"
            style={{
              padding: "10px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
            }}
          />

          {/* STOCK */}

          <input
            type="number"
            placeholder="Stock"
            value={form.stock}
            onChange={(e) =>
              setForm({
                ...form,
                stock: e.target.value,
              })
            }
            disabled={loading}
            min="0"
            style={{
              padding: "10px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
            }}
          />

          {/* DESCRIPTION */}

          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) =>
              setForm({
                ...form,
                description: e.target.value,
              })
            }
            disabled={loading}
            style={{
              padding: "10px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
              minHeight: "80px",
            }}
          />

          {/* IMAGE */}

          <div>
            <label
              style={{
                display: "block",
                fontWeight: "bold",
                marginBottom: "6px",
              }}
            >
              Product Image
            </label>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              disabled={loading}
            />

            <p
              style={{
                fontSize: "13px",
                color: "#6b7280",
                marginTop: "5px",
              }}
            >
              Maximum size: 10 MB
            </p>

            {editingProductId && (
              <p
                style={{
                  fontSize: "13px",
                  color: "#6b7280",
                  marginTop: "5px",
                }}
              >
                Select a new image only if you want to replace the existing image.
              </p>
            )}
          </div>

          {/* IMAGE PREVIEW */}

          {imagePreview && (
            <div>
              <p
                style={{
                  fontWeight: "bold",
                  marginBottom: "6px",
                }}
              >
                {editingProductId && !image
                  ? "Current Product Image"
                  : "Image Preview"}
              </p>

              <img
                src={imagePreview}
                alt="Product preview"
                style={{
                  width: "180px",
                  height: "180px",
                  objectFit: "cover",
                  borderRadius: "8px",
                  border: "1px solid #d1d5db",
                }}
              />
            </div>
          )}

          {/* CREATE / UPDATE BUTTON */}

          <button
            onClick={
              editingProductId
                ? handleUpdate
                : handleCreate
            }
            disabled={loading}
            style={{
              padding: "12px",
              background: editingProductId
                ? "#2563eb"
                : "#111827",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              fontWeight: "bold",
            }}
          >
            {loading
              ? editingProductId
                ? image
                  ? "Uploading & Updating..."
                  : "Updating..."
                : image
                  ? "Uploading & Creating..."
                  : "Creating..."
              : editingProductId
                ? "Update Product"
                : "Create Product"}
          </button>

          {/* CANCEL EDIT BUTTON */}

          {editingProductId && (
            <button
              onClick={handleCancelEdit}
              disabled={loading}
              style={{
                padding: "12px",
                background: "#6b7280",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: "bold",
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* PRODUCT LIST TITLE */}

      <h2
        style={{
          fontSize: "20px",
          fontWeight: "bold",
          marginBottom: "15px",
        }}
      >
        My Product List
      </h2>

      {/* PRICE RANGE FILTER */}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "20px",
        }}
      >
        {[
          { id: "all", label: "All" },
          { id: "under20", label: "Under ₹20,000" },
          { id: "20to40", label: "₹20,000 - ₹40,000" },
          { id: "40to60", label: "₹40,000 - ₹60,000" },
          { id: "above60", label: "Above ₹60,000" },
        ].map((filter) => (
          <button
            key={filter.id}
            onClick={() => setPriceRange(filter.id)}
            style={{
              padding: "9px 16px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              background:
                priceRange === filter.id
                  ? "#111827"
                  : "white",
              color:
                priceRange === filter.id
                  ? "white"
                  : "#111827",
              cursor: "pointer",
              fontWeight:
                priceRange === filter.id
                  ? "bold"
                  : "normal",
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* LOADING */}

      {loadingProducts && <p>Loading products...</p>}

      {/* ERROR */}

      {error && (
        <p style={{ color: "#dc2626" }}>
          {error}
        </p>
      )}

      {/* NO PRODUCTS */}

      {!loadingProducts &&
        !error &&
        products.length === 0 && (
          <div
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "8px",
            }}
          >
            No products found.
          </div>
        )}

      {/* NO PRODUCTS IN FILTER */}

      {!loadingProducts &&
        !error &&
        products.length > 0 &&
        filteredProducts.length === 0 && (
          <div
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "8px",
              color: "#6b7280",
            }}
          >
            No products found in this price range.
          </div>
        )}

      {/* PRODUCT LIST */}

      <div
        style={{
          display: "grid",
          gap: "12px",
        }}
      >
        {filteredProducts.map((p) => (
          <div
            key={p.id}
            style={{
              background: "white",
              padding: "18px",
              borderRadius: "8px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            {/* PRODUCT IMAGE */}

            {p.images?.length > 0 && (
              <img
                src={p.images[0].url}
                alt={p.name}
                style={{
                  width: "160px",
                  height: "160px",
                  objectFit: "cover",
                  borderRadius: "8px",
                  marginBottom: "12px",
                }}
              />
            )}

            {/* PRODUCT NAME */}

            <h3
              style={{
                fontWeight: "bold",
                fontSize: "18px",
              }}
            >
              {p.name}
            </h3>

            {/* ADMIN APPROVAL STATUS */}

            <div
              style={{
                display: "inline-block",
                marginTop: "8px",
                marginBottom: "10px",
                padding: "6px 12px",
                borderRadius: "20px",
                fontSize: "13px",
                fontWeight: "bold",
                color:
                  p.status === "APPROVED"
                    ? "#166534"
                    : p.status === "REJECTED"
                      ? "#991b1b"
                      : p.status === "CHANGES_REQUESTED"
                        ? "#92400e"
                        : "#1e40af",
                background:
                  p.status === "APPROVED"
                    ? "#dcfce7"
                    : p.status === "REJECTED"
                      ? "#fee2e2"
                      : p.status === "CHANGES_REQUESTED"
                        ? "#fef3c7"
                        : "#dbeafe",
              }}
            >
              Status: {(p.status || "PENDING").replaceAll("_", " ")}
            </div>

            {/* LATEST ADMIN REVIEW */}

            {p.reviews?.[0] && (
              <div
                style={{
                  marginTop: "8px",
                  marginBottom: "12px",
                  padding: "12px",
                  background: "#f9fafb",
                  border: "1px solid #e5e7eb",
                  borderRadius: "6px",
                }}
              >
                <p
                  style={{
                    fontWeight: "bold",
                    marginBottom: "5px",
                  }}
                >
                  Latest admin decision:{" "}
                  {String(p.reviews[0].action || "").replaceAll("_", " ")}
                </p>

                {p.reviews[0].reason && (
                  <p
                    style={{
                      color: "#b91c1c",
                      margin: 0,
                    }}
                  >
                    Feedback: {p.reviews[0].reason}
                  </p>
                )}

                {p.reviews[0].createdAt && (
                  <small style={{ color: "#6b7280" }}>
                    Reviewed:{" "}
                    {new Date(
                      p.reviews[0].createdAt
                    ).toLocaleString()}
                  </small>
                )}
              </div>
            )}

            {/* CATEGORY */}

            {p.category && (
              <p>
                Category: {p.category.name}
              </p>
            )}

            {/* PRICE */}

            <p>
              Price: ₹
              {Number(p.price).toLocaleString("en-IN")}
            </p>

            {/* STOCK */}

            <p>Stock: {p.stock}</p>

            {/* DESCRIPTION */}

            {p.description && (
              <p
                style={{
                  color: "#6b7280",
                  marginTop: "5px",
                }}
              >
                {p.description}
              </p>
            )}

            {/* EDIT AND DELETE BUTTONS */}

            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "15px",
              }}
            >
              <button
                onClick={() => handleEdit(p)}
                disabled={loading || deletingProductId !== null}
                style={{
                  padding: "9px 16px",
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                Edit
              </button>

              <button
                onClick={() => handleDelete(p.id, p.name)}
                disabled={
                  deletingProductId === p.id ||
                  loading
                }
                style={{
                  padding: "9px 16px",
                  background:
                    deletingProductId === p.id
                      ? "#9ca3af"
                      : "#dc2626",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor:
                    deletingProductId === p.id
                      ? "not-allowed"
                      : "pointer",
                  fontWeight: "bold",
                }}
              >
                {deletingProductId === p.id
                  ? "Deleting..."
                  : "Delete"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
