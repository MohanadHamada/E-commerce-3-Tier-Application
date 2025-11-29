# E-commerce 3-Tier Application

A simple e-commerce application with React frontend, Node.js backend, and MySQL database deployed on Kubernetes using ArgoCD.

![Kubernetes](https://img.shields.io/badge/kubernetes-%23326ce5.svg?style=for-the-badge&logo=kubernetes&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/mysql-%2300f.svg?style=for-the-badge&logo=mysql&logoColor=white)

## Architecture

![Project Architecture](images/diagram-export-10-13-2025-5_43_18-AM.png)

## Prerequisites

- Docker
- Minikube
- kubectl
- Helm
- Git

## Deployment Steps

### 1. Start Minikube

```bash
minikube start --cpus=4 --memory=8192
minikube addons enable ingress
```

### 2. Build and Load Docker Images

```bash
# Build frontend image
cd frontend
docker build -t frontend:latest .
cd ..

# Build backend image
cd backend
docker build -t backend:latest .
cd ..

# Load images into Minikube
minikube image load frontend:latest
minikube image load backend:latest
```

### 3. Install MySQL Operator

```bash
# Add Helm repository
helm repo add mysql-operator https://mysql.github.io/mysql-operator/
helm repo update

# Install MySQL Operator
helm install mysql-operator mysql-operator/mysql-operator \
  --namespace mysql-operator \
  --create-namespace

# Wait for operator to be ready
kubectl wait --for=condition=ready pod -l name=mysql-operator \
  -n mysql-operator --timeout=300s
```

### 4. Create RBAC for MySQL Operator

**Important:** This step is required to prevent the database from being in read-only mode.

The ClusterRoleBinding grants the MySQL Operator permissions to properly manage the InnoDBCluster, including setting the primary node to read-write mode.

```bash
# Apply RBAC configuration
kubectl apply -f database/mysql-operator-rbac.yaml
```

### 5. Deploy Database (Manual - Not Managed by ArgoCD)

```bash
# Create database namespace and resources
kubectl apply -f database/namespace.yaml
kubectl apply -f database/storageclass.yaml
kubectl apply -f database/mysql-root-secret.yaml
kubectl apply -f database/mysql-innodbcluster.yaml

# Wait for MySQL cluster to be ready
kubectl wait --for=condition=ready pod -l component=mysqld \
  -n database --timeout=600s

# Initialize database
kubectl apply -f database/mysql-init-job.yaml
kubectl wait --for=condition=complete job/mysql-init-job \
  -n database --timeout=120s

# Create PVC for backend uploads
kubectl apply -f database/backend-uploads-pvc.yaml
```

### 6. Install ArgoCD

```bash
# Create ArgoCD namespace
kubectl create namespace argocd

# Install ArgoCD
kubectl apply -n argocd -f \
  https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Wait for ArgoCD to be ready
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=argocd-server \
  -n argocd --timeout=300s

# Get admin password
kubectl -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d
echo

# Port forward to access ArgoCD UI
kubectl port-forward svc/argocd-server -n argocd 8080:443
```

Access ArgoCD at: https://localhost:8080
- Username: `admin`
- Password: (from command above)

### 7. Create Application in ArgoCD (Using GUI)

1. Open ArgoCD UI at https://localhost:8080
2. Login with admin credentials
3. Click **"+ NEW APP"**
4. Fill in the application details:
   - **Application Name**: `three-tier-app`
   - **Project**: `default`
   - **Sync Policy**: `Automatic`
   - **Repository URL**: Your Git repository URL
   - **Revision**: `HEAD` or `main`
   - **Path**: `k8s`
   - **Cluster URL**: `https://kubernetes.default.svc`
   - **Namespace**: `three-tier-app`
5. Click **"CREATE"**

ArgoCD will automatically sync and deploy the application.

### 8. Access the Application

```bash
# Add to /etc/hosts
echo "$(minikube ip) three-tier-app.local" | sudo tee -a /etc/hosts

# Open browser
# http://three-tier-app.local
```

## Application Screenshots

### Application Running
![App Running](images/Screenshot%20from%202025-10-12%2021-38-45.png)

### ArgoCD Application
![ArgoCD App](images/Screenshot%20from%202025-10-12%2021-39-15.png)

![ArgoCD Details](images/Screenshot%20from%202025-10-12%2021-39-37.png)

## Verify Deployment

```bash
# Check all pods
kubectl get pods -n three-tier-app
kubectl get pods -n database

# Check ArgoCD application status
kubectl get applications -n argocd

# Verify database is read-write (not read-only)
kubectl exec -it mysql-cluster-0 -n database -- \
  mysql -uroot -proot-password -e "SELECT @@read_only;"
# Should return 0 (read-write) for primary node
```

## Project Structure

```
.
├── frontend/          # React application
├── backend/           # Node.js API
├── database/          # MySQL InnoDBCluster manifests (manual deployment)
│   └── mysql-operator-rbac.yaml  # RBAC for operator permissions
├── k8s/               # Application manifests (managed by ArgoCD)
└── images/            # Screenshots
```

## Why ClusterRoleBinding is Required

Without the ClusterRoleBinding, the MySQL Operator lacks permissions to properly manage the InnoDBCluster, causing:

**Problem:** Database stuck in read-only mode
- The operator cannot elect a primary node
- All nodes default to read-only for safety
- Applications cannot write data

**Solution:** ClusterRoleBinding grants the operator permissions to:
- Manage StatefulSets and Pods
- Access Secrets and ConfigMaps
- Update cluster state and configuration
- Set the primary node to read-write mode

This is why Step 4 (RBAC) must be completed **before** deploying the database in Step 5.

## Cleanup

```bash
# Delete application from ArgoCD
kubectl delete application three-tier-app -n argocd

# Delete namespaces
kubectl delete namespace three-tier-app
kubectl delete namespace database
kubectl delete namespace argocd
kubectl delete namespace mysql-operator

# Stop Minikube
minikube stop
```

## Notes

- Database resources are deployed manually and not managed by ArgoCD
- Frontend and backend deployments are managed by ArgoCD from the `k8s/` folder
- Default database password is `root-password` (change in production)
- The ClusterRoleBinding is critical for proper database operation

