// Programa da depuração em C++: método, console e arquivo do computador.
#include <cstdio>

struct Square {
    int operator()(int value) const {
        int squared = value * value;
        return squared;  // PARADA
    }
};

int main() {
    int result = Square{}(7);
    std::printf("result %d\n", result);
    char line[32] = {0};
    const char* text = line;
    std::FILE* file = std::fopen("input.txt", "r");
    if (file != nullptr) {
        if (std::fgets(line, sizeof line, file) == nullptr) {
            line[0] = '\0';
        }
        std::fclose(file);
    }
    std::printf("read %s", text);  // PARADA
    return 0;
}
