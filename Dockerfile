# Stage 1: Build React frontend
FROM node:22-alpine AS frontend-build
WORKDIR /app/frontend
COPY src/package*.json ./
RUN npm install
COPY src/ ./
RUN npm run build

# Stage 2: Build Spring Boot JAR (with React dist bundled into static/)
FROM maven:3.9-eclipse-temurin-25 AS backend-build
WORKDIR /app/backend
COPY springboot-backend/pom.xml ./
RUN mvn -B dependency:go-offline
COPY springboot-backend/src ./src
COPY --from=frontend-build /app/frontend/dist ./src/main/resources/static
RUN mvn -B -DskipTests package

# Stage 3: Lightweight Java 25 runtime (tuned for Render's 512MB free tier)
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=backend-build /app/backend/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-Xmx384m", "-jar", "app.jar"]