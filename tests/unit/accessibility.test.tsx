/**
 * Accessibility Tests - NNH AI Studio
 * Using jest-axe for automated a11y testing
 */

import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { Button } from "@/components/ui/button";

expect.extend(toHaveNoViolations);

describe("Accessibility Tests", () => {
  describe("Button Component", () => {
    it("should have no accessibility violations", async () => {
      const { container } = render(<Button>Click me</Button>);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have no violations with disabled state", async () => {
      const { container } = render(<Button disabled>Disabled</Button>);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have no violations with icon", async () => {
      const { container } = render(
        <Button aria-label="Settings">
          <span aria-hidden="true">⚙️</span>
        </Button>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Form Elements", () => {
    it("should have proper label association", async () => {
      const { container } = render(
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" aria-describedby="email-hint" />
          <span id="email-hint">Enter your email address</span>
        </div>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Navigation", () => {
    it("should have accessible navigation structure", async () => {
      const { container } = render(
        <nav aria-label="Main navigation">
          <ul>
            <li>
              <a href="/dashboard">Dashboard</a>
            </li>
            <li>
              <a href="/reviews">Reviews</a>
            </li>
          </ul>
        </nav>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
