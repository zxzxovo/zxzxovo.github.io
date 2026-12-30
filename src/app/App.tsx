import { MotionConfig } from "motion/react";
import { Route, Routes } from "react-router";
import { BlogPage } from "@/pages/BlogPage";
import { FriendsPage } from "@/pages/FriendsPage";
import { HomePage } from "@/pages/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PostPage } from "@/pages/PostPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { ResumePage } from "@/pages/ResumePage";
import { Layout } from "./Layout";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<PostPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </MotionConfig>
  );
}
