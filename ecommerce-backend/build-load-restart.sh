#!/bin/bash

set -Eeuo pipefail

CLUSTER="ecommerce-dev"
NAMESPACE="ecommerce-dev"

SERVICES=(
    cart-service
    inventory-service
    order-service
    rating-service
    user-service
    analytics-service
    invoice-service
    payment-service
    search-service
    email-service
    shipping-service
)

echo "=========================================="
echo " ECOMMERCE MICROSERVICES DEPLOYMENT"
echo "=========================================="

# Verify Kind cluster
kind get clusters | grep -Fxq "$CLUSTER" || {
    echo "ERROR: Kind cluster $CLUSTER not found."
    exit 1
}

# Verify all Dockerfiles and Kubernetes deployments
echo "========== PRE-DEPLOYMENT CHECK =========="

for SERVICE in "${SERVICES[@]}"; do

    if [[ ! -f "$SERVICE/Dockerfile" ]]; then
        echo "ERROR: $SERVICE/Dockerfile not found."
        exit 1
    fi

    kubectl get deployment "$SERVICE" -n "$NAMESPACE" >/dev/null || {
        echo "ERROR: Deployment $SERVICE not found."
        exit 1
    }

    echo "Verified: $SERVICE"
done

# Build Docker images
echo
echo "========== BUILDING DOCKER IMAGES =========="

for SERVICE in "${SERVICES[@]}"; do

    echo
    echo "Building $SERVICE:dev"

    docker build \
        -t "$SERVICE:dev" \
        -f "$SERVICE/Dockerfile" \
        "$SERVICE"

    echo "BUILD SUCCESS: $SERVICE"
done

# Load images into Kind
echo
echo "========== LOADING IMAGES INTO KIND =========="

for SERVICE in "${SERVICES[@]}"; do

    echo
    echo "Loading $SERVICE:dev"

    kind load docker-image "$SERVICE:dev" --name "$CLUSTER"

    echo "LOAD SUCCESS: $SERVICE"
done

# Restart deployments
echo
echo "========== RESTARTING KUBERNETES DEPLOYMENTS =========="

for SERVICE in "${SERVICES[@]}"; do

    echo
    echo "Restarting $SERVICE"

    kubectl rollout restart deployment/"$SERVICE" \
        -n "$NAMESPACE"
done

# Verify rollouts
echo
echo "========== VERIFYING DEPLOYMENTS =========="

for SERVICE in "${SERVICES[@]}"; do

    echo
    echo "Checking $SERVICE"

    kubectl rollout status deployment/"$SERVICE" \
        -n "$NAMESPACE" \
        --timeout=180s
done

echo
echo "=========================================="
echo " ALL 11 SERVICES DEPLOYED SUCCESSFULLY"
echo "=========================================="

echo
echo "========== FINAL POD STATUS =========="

kubectl get pods -n "$NAMESPACE"
