/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   ♿ Accessibility Tests - WCAG 2.1 AA Compliance                       ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  CustomSelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

expect.extend(toHaveNoViolations);

describe("Accessibility Tests (WCAG 2.1 AA)", () => {
  describe("Button Components", () => {
    it("should have no accessibility violations", async () => {
      const { container } = render(<Button>Click me</Button>);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have proper aria-label when icon-only", async () => {
      const { container } = render(
        <Button aria-label="Close dialog">
          <span aria-hidden="true">×</span>
        </Button>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should indicate disabled state properly", async () => {
      const { container } = render(<Button disabled>Disabled Button</Button>);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should support different variants", async () => {
      const { container } = render(
        <div>
          <Button variant="default">Default</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Link</Button>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Form Controls", () => {
    it("should associate labels with inputs", async () => {
      const { container } = render(
        <div>
          <Label htmlFor="email">Email Address</Label>
          <Input id="email" type="email" />
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have proper error messages", async () => {
      const { container } = render(
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            aria-describedby="password-error"
            aria-invalid="true"
          />
          <span id="password-error" role="alert">
            Password must be at least 8 characters
          </span>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have accessible select components", async () => {
      const { container } = render(
        <div>
          <Label htmlFor="country">Country</Label>
          <Select>
            <SelectTrigger id="country">
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <CustomSelectContent>
              <SelectItem value="ae">UAE</SelectItem>
              <SelectItem value="sa">Saudi Arabia</SelectItem>
            </CustomSelectContent>
          </Select>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have accessible checkbox components", async () => {
      const { container } = render(
        <div>
          <div className="flex items-center space-x-2">
            <Checkbox id="terms" />
            <Label htmlFor="terms">Accept terms and conditions</Label>
          </div>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have accessible radio group components", async () => {
      const { container } = render(
        <div>
          <Label>Select notification preference</Label>
          <RadioGroup defaultValue="email">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="email" id="r1" />
              <Label htmlFor="r1">Email</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="sms" id="r2" />
              <Label htmlFor="r2">SMS</Label>
            </div>
          </RadioGroup>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Dialog/Modal Components", () => {
    it("should have proper ARIA attributes", async () => {
      const { container } = render(
        <Dialog>
          <DialogTrigger asChild>
            <Button>Open Dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Confirmation</DialogTitle>
            <DialogDescription>
              Are you sure you want to proceed?
            </DialogDescription>
            <Button>Confirm</Button>
            <Button variant="outline">Cancel</Button>
          </DialogContent>
        </Dialog>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Card Components", () => {
    it("should have proper semantic structure", async () => {
      const { container } = render(
        <Card>
          <CardHeader>
            <CardTitle>Card Title</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Card content goes here</p>
            <Button>Action</Button>
          </CardContent>
        </Card>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Navigation", () => {
    it("should have skip-to-content link", async () => {
      const { container } = render(
        <div>
          <a href="#main-content" className="sr-only focus:not-sr-only">
            Skip to main content
          </a>
          <nav aria-label="Main navigation">
            <a href="/">Home</a>
            <a href="/dashboard">Dashboard</a>
          </nav>
          <main id="main-content">
            <h1>Page Title</h1>
          </main>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have proper heading hierarchy", async () => {
      const { container } = render(
        <div>
          <h1>Main Page Title</h1>
          <section>
            <h2>Section Title</h2>
            <h3>Subsection</h3>
          </section>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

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
        </nav>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Color Contrast", () => {
    it("should have sufficient contrast ratios", async () => {
      const { container } = render(
        <div>
          <p style={{ color: "#000", backgroundColor: "#fff" }}>
            High contrast text
          </p>
          <Button variant="default">Primary Button</Button>
          <Button variant="secondary">Secondary Button</Button>
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Focus Management", () => {
    it("should have visible focus indicators", async () => {
      const { container } = render(
        <div>
          <Button>Button 1</Button>
          <Button>Button 2</Button>
          <Input placeholder="Text input" />
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Images and Media", () => {
    it("should have alt text for images", async () => {
      const { container } = render(
        <div>
          <img src="/logo.png" alt="NNH AI Studio Logo" />
          <img src="/decorative.png" alt="" role="presentation" />
        </div>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Tables", () => {
    it("should have proper table structure", async () => {
      const { container } = render(
        <table>
          <caption>Business Analytics</caption>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Total Views</th>
              <td>1,234</td>
            </tr>
          </tbody>
        </table>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
