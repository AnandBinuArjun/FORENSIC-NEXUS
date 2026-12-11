import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Apache-2.0 Licence",
  description:
    "ForensicNexus is free and open-source software licensed under the Apache License, Version 2.0.",
  alternates: { canonical: "/license" },
};

export default function LicensePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Licence", path: "/license" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Open-Source Licensing</p>
          <h1 className="page-title">Apache License, Version 2.0</h1>
          <p className="lead">
            ForensicNexus is free and open-source software licensed under the Apache License,
            Version 2.0. You may inspect, self-host, modify, and redistribute the software in
            accordance with the Apache-2.0 terms and NOTICE file.
          </p>

          <div className="panel" style={{ marginBottom: "1.5rem" }}>
            <p className="mono" style={{ fontSize: "0.86rem", color: "var(--nexus-text-secondary)" }}>
              Copyright 2026 {SITE.author.name} ({SITE.author.website})
              <br />
              Licensed under the Apache License, Version 2.0 (the &quot;License&quot;); you may not
              use this software except in compliance with the License. Unless required by applicable
              law or agreed to in writing, software distributed under the License is distributed on
              an &quot;AS IS&quot; BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either
              express or implied.
            </p>
          </div>

          <a
            href={SITE.licenseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            Read Full LICENSE on GitHub
          </a>
        </div>
      </section>
    </>
  );
}
