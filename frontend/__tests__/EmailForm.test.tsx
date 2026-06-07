import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EmailForm from "@/components/EmailForm";

describe("EmailForm", () => {
  it("wyświetla wszystkie pola formularza", () => {
    render(<EmailForm onSubmit={() => {}} />);
    expect(screen.getByPlaceholderText("Do: email@example.com")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Temat")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Treść wiadomości (min. 10 znaków)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Wyślij" })).toBeInTheDocument();
  });

  it("pokazuje błędy przy pustym formularzu", async () => {
    render(<EmailForm onSubmit={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Wyślij" }));
    expect(await screen.findByText("Nieprawidłowy adres email")).toBeInTheDocument();
    expect(screen.getByText("Temat jest wymagany")).toBeInTheDocument();
    expect(screen.getByText("Treść musi mieć minimum 10 znaków")).toBeInTheDocument();
  });

  it("pokazuje błąd przy za krótkiej treści", async () => {
    render(<EmailForm onSubmit={() => {}} />);
    await userEvent.type(screen.getByPlaceholderText("Do: email@example.com"), "test@test.com");
    await userEvent.type(screen.getByPlaceholderText("Temat"), "Temat");
    await userEvent.type(screen.getByPlaceholderText("Treść wiadomości (min. 10 znaków)"), "Za krotka");
    await userEvent.click(screen.getByRole("button", { name: "Wyślij" }));
    expect(await screen.findByText("Treść musi mieć minimum 10 znaków")).toBeInTheDocument();
  });

  it("wywołuje onSubmit z poprawnymi danymi", async () => {
    const onSubmit = jest.fn();
    render(<EmailForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByPlaceholderText("Do: email@example.com"), "jan@test.com");
    await userEvent.type(screen.getByPlaceholderText("Temat"), "Testowy temat");
    await userEvent.type(screen.getByPlaceholderText("Treść wiadomości (min. 10 znaków)"), "To jest testowa treść wiadomości");
    await userEvent.click(screen.getByRole("button", { name: "Wyślij" }));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      to: "jan@test.com",
      subject: "Testowy temat",
      body: "To jest testowa treść wiadomości",
    });
  });

  it("pokazuje 'Wysyłanie...' gdy isPending = true", () => {
    render(<EmailForm onSubmit={() => {}} isPending={true} />);
    expect(screen.getByRole("button", { name: "Wysyłanie..." })).toBeDisabled();
  });
});
