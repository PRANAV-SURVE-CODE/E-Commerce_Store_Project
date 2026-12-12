# 🛒 E-Commerce Store Project

A full-stack e-commerce web application built with **Spring Boot**, **MySQL**, **Spring Data JPA**, and **HTML, CSS, and JavaScript** served directly from `src/main/resources/static`.

---

## ✨ Key Highlights

* Full-stack architecture combining a Maven-based Spring Boot backend with static frontend files (`ecommerce.html`, `ecommerceC.css`, `ecommerceJ.js`).
* Modular backend structure covering security, authentication utilities, service logic, and application tests.
* Relational persistence with Spring Data JPA connected to the MySQL database `ecommerce_store`.
* Local configuration documented clearly so you can run the app on your machine quickly.

---

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java, Spring Boot, Spring Data JPA, Maven (`mvnw` / `mvnw.cmd`) |
| **Database** | MySQL |
| **Frontend** | HTML5, CSS3 (`ecommerceC.css`), JavaScript (`ecommerceJ.js`) |
| **Testing** | Spring Boot Test (`EcommerceStoreApplicationTests`) |

---

## 📁 Project Structure

```text
ecommerce_store/
├── .mvn/wrapper/
├── src/
│   ├── main/
│   │   ├── java/com/example/ecommerce_store/
│   │   │   ├── security/
│   │   │   └── service/
│   │   └── resources/
│   │       ├── static/
│   │       │   ├── ecommerce.html
│   │       │   ├── ecommerceC.css
│   │       │   └── ecommerceJ.js
│   │       └── application.properties
│   └── test/
│       └── java/com/example/ecommerce_store/
│           └── EcommerceStoreApplicationTests.java
├── .gitattributes
├── .gitignore
├── mvnw
├── mvnw.cmd
└── pom.xml
