import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "../../../test/testUtils";
import { BookInlineLoader, BookLoader } from "./BookLoader";

describe("BookLoader", () => {
    it("renders open-book status container with custom label and brand title", () => {
        renderWithProviders(
            <BookLoader
                variant="fullscreen"
                showBrand
                label="Membuka ruang bacamu..."
            />,
        );

        const status = screen.getByRole("status", {
            name: "Membuka ruang bacamu...",
        });
        expect(status).toBeInTheDocument();
        expect(status).toHaveClass("bg-transparent");
        expect(screen.getByText("A'Bookshelf")).toBeInTheDocument();
        expect(screen.getByText("Membuka ruang bacamu...")).toBeInTheDocument();
    });

    it("renders page and compact section sizes properly", () => {
        const { container } = renderWithProviders(
            <BookLoader variant="page" size="sm" label="Memuat rak..." />,
        );

        expect(container.querySelector(".mbs-book-scene--sm")).toBeTruthy();
        expect(container.querySelectorAll(".mbs-book-leaf")).toHaveLength(3);

        const status = screen.getByRole("status", { name: "Memuat rak..." });
        expect(status).toHaveClass("min-h-screen", "w-full", "items-center", "justify-center");
    });
});

describe("BookInlineLoader", () => {
    it("renders miniature open-book loader with light tone and optional label", () => {
        const { container } = renderWithProviders(
            <BookInlineLoader tone="light" label="Mengupload..." />,
        );

        expect(screen.getByRole("status", { name: "Mengupload..." })).toBeInTheDocument();
        expect(container.querySelector(".mbs-inline-book--light")).toBeTruthy();
        expect(screen.getByText("Mengupload...")).toBeInTheDocument();
    });
});
